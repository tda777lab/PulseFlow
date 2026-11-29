# 4. RabbitMQ и Redis — EC2, установка и проверка

EC2: `pulseflow-messaging` (`10.0.1.20`), Frankfurt (`eu-central-1`).

## 4.1. Создание EC2

Использовать сеть из [этапа 1](1-network-VPCmd.md) и IAM Role из [этапа 2](2-postgres-EC2.md).

| Поле | Значение |
|---|---|
| Name | `pulseflow-messaging` |
| Instance ID | `i-0c2ffecf2a929dc4f` |
| AMI | Amazon Linux 2023, x86_64 |
| Instance type | `t3.small` (2 vCPU, 2 GiB) |
| CPU credits | Standard |
| Storage | 8 GiB, `gp3` (выбрано при создании) |
| Key pair | Proceed without a key pair |
| VPC | `pulseflow-vpc` |
| Subnet | `pulseflow-subnet` (`eu-central-1a`) |
| Primary private IP | `10.0.1.20` |
| Auto-assign public IP | Enable |
| Security group | `pulseflow-internal-sg` |
| IAM instance profile | `pulseflow-ec2-ssm` |

Подключиться через `EC2 → Instances → Connect → SSM Session Manager`.
Входящие порты из интернета не открывать.

## 4.2. Docker и Docker Compose

Повторить установку из [этапа 3, разделы 3.1–3.2](3-postgres-deployment.md).

```bash
sudo dnf install -y docker
sudo systemctl enable --now docker
sudo systemctl status docker
```

```bash
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -fL https://github.com/docker/compose/releases/download/v2.32.4/docker-compose-linux-x86_64 -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
sudo docker compose version
```

Docker и его автозапуск включены. Команды установки Compose соответствуют предыдущему этапу; версия на этой EC2 отдельно не зафиксирована.

## 4.3. RabbitMQ

```bash
sudo mkdir -p /opt/pulseflow/runtime/rabbitmq
cd /opt/pulseflow/runtime/rabbitmq
sudo curl -fL https://raw.githubusercontent.com/tda777lab/PulseFlow/develop/infra/runtime/rabbitmq/compose.yaml -o compose.yaml
sudo nano .env
```

Содержимое `.env`:

```dotenv
PULSEFLOW_RABBITMQ_USER=pulseflow
PULSEFLOW_RABBITMQ_PASSWORD='CHANGE_ME'
```

Заменить `CHANGE_ME` своим паролем. Одинарные кавычки предотвращают интерполяцию `$` в пароле средствами Docker Compose. Реальный пароль не коммитить. При формировании AMQP URI специальные символы пароля требуют отдельного URL-кодирования.

```bash
sudo chmod 600 .env
sudo docker compose config --quiet
sudo docker compose up -d
sudo docker compose ps
```

Актуальная конфигурация в `infra/runtime/rabbitmq/compose.yaml`:

- Image: `rabbitmq:4.1-management-alpine` (проверенная версия RabbitMQ: 4.1.8).
- AMQP: `5672`, доступ между EC2 через Security Group.
- Management API: `127.0.0.1:15672` на EC2.
- Named volume: `rabbitmq_rabbitmq_data`.
- `restart: unless-stopped`, healthcheck `rabbitmq-diagnostics -q ping`.

## 4.4. Redis

```bash
sudo mkdir -p /opt/pulseflow/runtime/redis
cd /opt/pulseflow/runtime/redis
sudo curl -fL https://raw.githubusercontent.com/tda777lab/PulseFlow/develop/infra/runtime/redis/compose.yaml -o compose.yaml
sudo docker compose config --quiet
sudo docker compose up -d
sudo docker compose ps
```

- Image: `redis:8.4-alpine`.
- Port: `6379`, доступ между EC2 через Security Group.
- Named volume: `redis_redis_data`.
- `restart: unless-stopped`, healthcheck `redis-cli ping`.
- `.env` не требуется; аутентификация Redis текущим Compose не настроена.

Оба контейнера отображались как `running (healthy)` в LazyDocker.

## 4.5. LazyDocker

Установка по процедуре предыдущего развёртывания:

```bash
cd /tmp
curl -fsSL https://raw.githubusercontent.com/jesseduffield/lazydocker/master/scripts/install_update_linux.sh | bash
sudo install -m 755 ~/.local/bin/lazydocker /usr/local/bin/lazydocker
sudo usermod -aG docker "$(whoami)"
newgrp docker
```

Проверенная версия интерфейса: 0.25.2. Группа `docker` предоставляет доступ, эквивалентный root; использовать только для доверенного административного пользователя.

Для работы с Compose-проектом запускать LazyDocker из его директории. Если `.env` создан через `sudo nano`, обычный пользователь может получить `permission denied`, а панели Projects и Services не появятся.

```bash
cd /opt/pulseflow/runtime/rabbitmq
sudo chown "$(whoami):$(id -gn)" .env
sudo chmod 600 .env
docker compose config --quiet
lazydocker
```

Проверено: после изменения владельца `.env` панели Compose появились.

| Клавиша | Действие |
|---|---|
| `1` | Projects |
| `2` | Services |
| `3` | Containers |
| `Shift+U` в Services | Up project, применить Compose |
| `Shift+E` в Containers | Консоль выбранного контейнера |
| `x` | Меню доступных действий |
| `q` | Выход |

Обычный Restart не применяет изменённый Compose.

## 4.6. Исправление Management API

Первоначально использовался образ `rabbitmq:4.1-alpine`. Management Plugin был включён вручную из консоли контейнера:

```bash
rabbitmq-plugins enable rabbitmq_management
```

TBunny смог отправить и прочитать сообщения, но счётчики очереди оставались нулевыми. Команда внутри контейнера подтвердила наличие двух сообщений:

```bash
rabbitmqctl list_queues name messages
```

Результат: `test_queue` — `2`.

Причина установлена командой:

```bash
cat /etc/rabbitmq/conf.d/20-management_agent.disable_metrics_collector.conf
```

Результат:

```ini
management_agent.disable_metrics_collector = true
```

Исправление внесено в `infra/runtime/rabbitmq/compose.yaml` в ветке `develop`: образ заменён на `rabbitmq:4.1-management-alpine`, добавлен порт `127.0.0.1:15672:15672`. Повторно скачан Compose командой из раздела 4.3; применён через LazyDocker (`2` → `Shift+U`). Ручное включение плагина при новом развёртывании не требуется.

Логи после пересоздания подтвердили успешный запуск четырёх плагинов:

- `rabbitmq_prometheus`
- `rabbitmq_management`
- `rabbitmq_management_agent`
- `rabbitmq_web_dispatch`

## 4.7. TBunny — проверка RabbitMQ

TBunny 0.24.0 установлен и запущен на EC2. Точная команда первоначальной установки не зафиксирована. Бинарные файлы доступны на [странице релизов TBunny](https://github.com/anadale/tbunny/releases/tag/v0.24.0).

```bash
tbunny
```

`Shift+L` → `a` — добавить подключение:

| Поле | Значение |
|---|---|
| Name | `PulseFlow Local` |
| Type | Direct |
| URL | `http://127.0.0.1:15672` |
| Username | `pulseflow` |
| Password | Из `.env` |

Не использовать динамический IP Docker-контейнера. В TBunny 0.24.0 существующее подключение через интерфейс не редактируется; создаётся новое, старое можно удалить после переключения на новое.

Проверка:

1. `Shift+Q` → `c` — создать тестовую очередь, classic, durable, vhost `/`.
2. Выбрать очередь → `p` — Publish message. Ввести JSON и подтвердить Publish.
3. Проверить MR (Ready), MU (Unacknowledged), MT (Total).
4. `m` — Get messages, Ack Mode `Nack message requeue true`, Encoding `Auto`, Count `1`.
5. Выбрать `Get Message(s)` → `Enter` на полученном сообщении — просмотр Payload.
6. `Esc` до списка очередей → `Ctrl+D` — удалить только тестовую очередь.

Первый тест подтвердил получение JSON `{"message":"Hello PulseFlow","id":1}`.
После перехода на management-образ повторный тест в `test_queue23` подтвердил исправление счётчиков: **MR=1, MU=0, MT=1**. Удаление последней тестовой очереди и старого подключения отдельно не подтверждено.

## 4.8. TRedis — проверка Redis

TRedis 1.2.0 успешно запущен на Amazon Linux 2023. Точная команда скачивания и финальная установка в PATH не зафиксированы.

```bash
tredis
```

Подключение: имя `PulseFlow Redis`, URL `redis://127.0.0.1:6379/0`.

Проверено: подключение и просмотр INFO (один подключённый клиент, ключей нет, `used_memory_human` около 1.35 MiB, RSS около 22.80 MiB).

- `:` — выбор ресурса (например, `info` или `keys`), не консоль Redis-команд.
- `R` — обновление; `j` / `k` — перемещение; `/` — поиск; `n` / `N` — следующее / предыдущее совпадение.

Проверка записи и чтения ключа не подтверждена. При необходимости выполнить из консоли контейнера Redis:

```bash
redis-cli SET pulseflow:smoke-test ok EX 60
redis-cli GET pulseflow:smoke-test
redis-cli DEL pulseflow:smoke-test
```

Ожидаемый результат: `OK`, `ok`, `1` (если ключ ещё не истёк).

## Результат и следующие шаги

RabbitMQ и Redis развёрнуты на одной EC2. RabbitMQ проверен отправкой и чтением сообщений, Management API и счётчики очереди работают. Redis отвечает на подключение и INFO.

Ещё не проверено / не настроено:

- Подключение PulseFlow к RabbitMQ и Redis по приватному IP с другой EC2.
- Запись/чтение ключа Redis и автозапуск сервисов после перезагрузки EC2.
- RabbitMQ Prometheus Plugin активен, но порт `15692` не опубликован для будущей VM мониторинга.
- Сохранение данных RabbitMQ при пересоздании не проверено: имя узла изменилось вместе с hostname контейнера. Named volume сам по себе не гарантирует повторное использование базы узла; до эксплуатации с реальными данными следует закрепить стабильное имя узла и проверить восстановление.

Следующий этап: развёртывание PulseFlow и HAProxy на VM 01, миграции PostgreSQL и сквозной smoke test.
