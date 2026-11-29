# 3. PostgreSQL — установка и проверка

EC2: `pulseflow-postgres` (`10.0.1.30`), Frankfurt (`eu-central-1`).

## 3.1. Docker и автозапуск

В Linux-консоли SSM:

```bash
sudo dnf install -y docker
sudo systemctl enable --now docker
sudo systemctl status docker
```

`enable` включает автозапуск Docker при загрузке EC2, `--now` запускает его сразу. Проверка: Docker запущен. Нажать `q` для выхода из просмотра статуса.

## 3.2. Docker Compose

```bash
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -fL https://github.com/docker/compose/releases/download/v2.32.4/docker-compose-linux-x86_64 -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
sudo docker compose version
```

Проверено: `Docker Compose version v2.32.4`.

## 3.3. Рабочая папка и конфигурация

```bash
sudo mkdir -p /opt/pulseflow/runtime/postgres
cd /opt/pulseflow/runtime/postgres
sudo curl -fL https://raw.githubusercontent.com/tda777lab/PulseFlow/develop/infra/runtime/postgres/compose.yaml -o compose.yaml
ls -la
```

Источник: `infra/runtime/postgres/compose.yaml`. Весь репозиторий скачивать не нужно.

## 3.4. Environment

Подготовить локальный `.env` на Windows и хранить его вне Git-репозитория:

```dotenv
PULSEFLOW_POSTGRES_DB=pulseflow
PULSEFLOW_POSTGRES_USER=pulseflow
PULSEFLOW_POSTGRES_PASSWORD=CHANGE_ME
```

Заменить `CHANGE_ME` своим паролем. Этот же пароль понадобится PulseFlow.

На EC2 в рабочей папке:

```bash
sudo nano .env
```

Вставить содержимое локального файла. `Ctrl+O`, `Enter` — сохранить; `Ctrl+X` — выйти.

```bash
sudo chmod 600 .env
sudo docker compose config --quiet
```

Проверка: команда завершается без ошибок. Реальные пароли не сохранять в Git.

## 3.5. Запуск PostgreSQL

```bash
sudo docker compose up -d
sudo docker compose ps
```

Проверка: `Up (healthy)` (при первом запуске сначала `health: starting`).

- Image: `postgres:18.4-alpine`.
- Port: `5432`, доступ между EC2 через Security Group.
- Named volume: `postgres_postgres_data`, сохраняет данные.
- `restart: unless-stopped` уже задан в Compose.

## 3.6. Adminer

В той же Linux-консоли:

```bash
sudo docker run -d \
  --name adminer \
  --restart unless-stopped \
  --network postgres_default \
  -p 127.0.0.1:8080:8080 \
  -e ADMINER_DEFAULT_SERVER=postgres \
  adminer
sudo docker ps
```

Adminer подключён к Docker-сети PostgreSQL. Веб-порт доступен только на localhost EC2, не из интернета. Контейнер создан отдельно от Compose.

## 3.7. SSM Port Forwarding (Windows)

Открыть **локальный PowerShell**, не Linux-консоль EC2.

```powershell
aws --version
aws login --region eu-central-1
aws sts get-caller-identity
session-manager-plugin --version
```

Проверено: AWS CLI v2.36.29 и Session Manager Plugin v1.2.835.0 уже были установлены. Авторизация через браузер, без создания постоянных Access Keys. В выполненном сеансе использовался root-аккаунт; для дальнейшей работы предпочтительна отдельная IAM-идентичность с нужными правами.

```powershell
aws ssm start-session `
  --target i-0f88a643dccff37a4 `
  --document-name AWS-StartPortForwardingSession `
  --parameters portNumber=8080,localPortNumber=8080 `
  --region eu-central-1
```

При пересоздании EC2 заменить `--target` новым Instance ID.

Не закрывая PowerShell, открыть http://localhost:8080. Туннель перенаправляет порт Windows на локальный порт Adminer на EC2. Закрыть туннель можно через `Ctrl+C`.

## 3.8. Проверка базы через браузер

| Поле Adminer | Значение |
|---|---|
| System | PostgreSQL |
| Server | `postgres` |
| Username | `pulseflow` |
| Password | Из `.env` |
| Database | `pulseflow` |

Нажать **Login → SQL command** и выполнить:

```sql
SELECT 1;
```

Проверено: запрос вернул `1`, одна строка. PostgreSQL и доступ через SSM-туннель работают.

Миграции PulseFlow ещё не выполнены. Связь между разными EC2 и автозапуск после перезагрузки отдельно не проверялись.
