# 5. PulseFlow × 2 + HAProxy — EC2, развёртывание и проверка

EC2: `pulseflow-app` (`10.0.1.10`), Frankfurt (`eu-central-1`).

Дата проверки: 29 ноября 2026 года.

## 5.1. Создание EC2

`EC2 → Instances → Launch instances`.

| Параметр | Значение |
|---|---|
| Name | `pulseflow-app` |
| AMI | Amazon Linux 2023, x86_64 (`ami-05c004dfbe7bcbe3a`) |
| Instance type | `t3.small` (2 vCPU, 2 GiB RAM) |
| CPU credits | Standard |
| Key pair | Proceed without a key pair |
| Storage | 8 GiB, gp3 (выбрано при создании; сверить в Details) |
| VPC | `pulseflow-vpc` |
| Subnet | `pulseflow-subnet` (`subnet-0a77a602d8776eb11`) |
| Private IP | `10.0.1.10` |
| Auto-assign public IP | Enable |
| Security group | `pulseflow-internal-sg` (`sg-003cdcd95b32d7905`) |
| IAM instance profile | `pulseflow-ec2-ssm` |
| IMDS | IMDSv2 required; hop limit 2 |

Используется существующая сеть из этапа 1 и IAM Role из этапа 2. Тип `t3.small` выбран для первоначального теста; достаточность CPU и RAM ещё предстоит измерить. В режиме Standard после исчерпания CPU-кредитов производительность CPU ограничивается базовым уровнем.

Подключение: `EC2 → pulseflow-app → Connect → SSM Session Manager`.

Внешний доступ к HTTP 80 на данном этапе не открывался.

## 5.2. Docker, Docker Compose и LazyDocker

Использован собственный установщик. Его точная команда в этом сеансе не зафиксирована.

Проверка:

```bash
docker --version
docker compose version
lazydocker --version
systemctl is-active docker
systemctl is-enabled docker
```

Фактический результат:

```text
Docker version 25.0.14, build 0bab007
Docker Compose version v5.8.1
LazyDocker 0.25.2 (linux/amd64)
active
enabled
```

Docker запущен, автозапуск включён. Compose и LazyDocker работают от текущего пользователя.

## 5.3. Рабочая папка и конфигурация

В Linux-консоли SSM на `pulseflow-app`:

```bash
sudo mkdir -p /opt/pulseflow/runtime/app
cd /opt/pulseflow/runtime/app

sudo curl -fL https://raw.githubusercontent.com/tda777lab/PulseFlow/develop/infra/runtime/app/compose.yaml -o compose.yaml
sudo curl -fL https://raw.githubusercontent.com/tda777lab/PulseFlow/develop/infra/runtime/app/haproxy.cfg -o haproxy.cfg

ls -la
```

Источники: `infra/runtime/app/compose.yaml` и `infra/runtime/app/haproxy.cfg`. Дублировать конфигурацию в `infra/aws/manual/` не нужно.

## 5.4. Environment

```bash
sudo nano .env
```

Содержимое (пароли заменены заглушками):

```dotenv
PULSEFLOW_IMAGE=ghcr.io/tda777lab/pulseflow-api:sha-67f06e128843e6455064ff4a63fae1a18877cbf6

PULSEFLOW_POSTGRES_HOST=10.0.1.30
PULSEFLOW_POSTGRES_DB=pulseflow
PULSEFLOW_POSTGRES_USER=pulseflow
PULSEFLOW_POSTGRES_PASSWORD='CHANGE_ME'

PULSEFLOW_RABBITMQ_HOST=10.0.1.20
PULSEFLOW_RABBITMQ_USER=pulseflow
PULSEFLOW_RABBITMQ_PASSWORD='CHANGE_ME'

PULSEFLOW_REDIS_HOST=10.0.1.20
```

Подставить реальные пароли, установленные при развёртывании PostgreSQL и RabbitMQ. Одинарные кавычки защищают от подстановки переменных Compose, но не являются частью значения. Пароль RabbitMQ в данном Compose вставляется в AMQP URI: зарезервированные символы необходимо percent-encode. Пароль PostgreSQL вставляется в строку подключения Npgsql: при наличии разделителей или кавычек необходимо корректное экранирование для этого формата. Реальные секреты не сохранять в Git.

`Ctrl+O`, `Enter` — сохранить; `Ctrl+X` — выйти.

```bash
sudo chown "$(whoami):$(id -gn)" .env
chmod 600 .env
docker compose config --quiet
```

Проверка конфигурации прошла без ошибок. Владение `.env` передано пользователю SSM, чтобы LazyDocker мог читать Compose-проект. Команда `config --quiet` не выводит значения секретов.

## 5.5. Запуск проекта

Перед запуском убедиться, что `pulseflow-postgres` и `pulseflow-messaging` находятся в состоянии Running, а их контейнеры готовы принимать подключения.

```bash
cd /opt/pulseflow/runtime/app
lazydocker
```

1. Нажать `2` — панель Services.
2. Выбрать `api-1` (или другой сервис проекта).
3. Нажать `Shift+U` — Up project, при запросе подтвердить.

Эквивалентная команда:

```bash
docker compose up -d
```

Compose скачивает образы, создаёт Docker-сеть `app_default` и контейнеры. Сервис `migrations` выполняет EF Core migrations. `api-1` и `api-2` запускаются только после успешного завершения миграций, затем запускается HAProxy.

| Сервис | Назначение |
|---|---|
| `migrations` | Одноразовое выполнение миграций PostgreSQL |
| `api-1` | PulseFlow API + consumer |
| `api-2` | PulseFlow API + consumer |
| `haproxy` | Балансировка HTTP, `haproxy:3.2.9-alpine` |

API используют внутренний порт 8080. HAProxy публикует порт EC2 `80` → порт контейнера `8080`, балансирует запросы методом round-robin и проверяет `/health/ready` каждого backend с ожидаемым HTTP 200.

## 5.6. Ошибка первого запуска и исправление

При первом запуске образы скачались, но миграция завершилась с кодом `1`:

```text
Failed to connect to 10.0.1.30:5432
SocketException (113): No route to host
```

Остальные сервисы остались в статусе `Created`. Причина: EC2 `pulseflow-postgres` ранее была остановлена для экономии средств.

Исправление:

1. Запустить `pulseflow-postgres` в AWS и дождаться готовности PostgreSQL.
2. На `pulseflow-app` повторить `docker compose up -d` (или Up project в LazyDocker).

Проверка состояния:

```bash
docker compose ps -a
```

После повторного запуска в LazyDocker подтверждены следующие статусы:

| Сервис | Статус |
|---|---|
| `migrations` | Exited (0) |
| `api-1` | Running |
| `api-2` | Running |
| `haproxy` | Running |

В логах `api-1` подтверждены успешные запросы `SELECT 1` к PostgreSQL, чтение `__EFMigrationsHistory` и сообщение `Mandatory startup initialization completed successfully` после инициализации RabbitMQ, Redis и consumer.

На старте также были зафиксированы временные Unhealthy-состояния зависимостей до завершения инициализации. Предупреждение HTTPS redirect и сообщение об отсутствии `libgssapi_krb5.so.2` не помешали успешной readiness-проверке; их причины и необходимость исправления отдельно не исследовались.

## 5.7. HTTP readiness через HAProxy

Выполнить на `pulseflow-app`:

```bash
curl -i http://127.0.0.1/health/ready
```

Фактический результат:

```text
HTTP/1.1 200 OK
content-type: text/plain
server: Kestrel

Healthy
```

Проверка `/health` ранее вернула HTTP 404. Это не ошибка HAProxy: корректный endpoint указан в `haproxy.cfg` — `/health/ready`.

## Результат и следующий этап

- EC2 `pulseflow-app` развёрнута.
- EF Core migrations успешно завершены.
- Два API-контейнера и HAProxy запущены.
- HTTP readiness через HAProxy подтверждена; межсерверная связь с зависимостями работает для ответившего экземпляра.

Отдельная readiness-проверка каждого API, фактическое распределение запросов, сквозной путь ingestion → RabbitMQ → consumer → PostgreSQL, внешний доступ для k6, мониторинг и производительность ещё не проверены.

Следующий этап: отправить тестовое событие и подтвердить его сохранение в PostgreSQL. Затем развернуть Prometheus и Grafana. Для последующего нагрузочного теста отдельно зафиксировать состояние CPU-кредитов и доступную RAM.
