# 2. PostgreSQL — EC2 и IAM Role

Region: **Frankfurt (`eu-central-1`)**.

## 2.1. IAM Role (один раз для всех VM)

1. `IAM → Roles → Create role`.
2. Trusted entity type: **AWS service**; Service / Use case: **EC2**.
3. **Next** → найти и отметить `AmazonSSMManagedInstanceCore`.
4. **Next** → заполнить:

| Поле | Значение |
|---|---|
| Role name | `pulseflow-ec2-ssm` |
| Description | Session Manager access for PulseFlow EC2 |

5. **Create role**.

Роль позволяет EC2 работать с Systems Manager, чтобы мы могли подключаться к Linux через браузер без SSH-ключей.

## 2.2. Создание EC2

`EC2 → Instances → Launch instances`

| Поле | Значение |
|---|---|
| Name | `pulseflow-postgres` |
| AMI | Amazon Linux 2023, x86_64 |
| Instance type | `c7i-flex.large` (2 vCPU, 4 GiB; выбранный для плана тип, проверить в Details) |
| Key pair | Proceed without a key pair |
| Storage | 8 GiB, `gp3` |

`Network settings → Edit`:

| Поле | Значение |
|---|---|
| VPC | `pulseflow-vpc` |
| Subnet | `pulseflow-subnet` |
| Auto-assign public IP | Enable |
| Firewall | Select existing security group |
| Security group | `pulseflow-internal-sg` |
| Advanced network configuration → Primary IP | `10.0.1.30` |

Приватный IP нужен для подключения PulseFlow к PostgreSQL. Публичный IP нужен для выхода в интернет через Internet Gateway; входящие порты из интернета не открываем.

`Advanced details → IAM instance profile` → `pulseflow-ec2-ssm`.

Если профиль не отображается, обновить список. Остальные параметры оставить по умолчанию.

Нажать **Launch instance → View all instances**.

Проверка: **Running**, затем **2/2 checks passed**.

## 2.3. Подключение к Linux

1. `EC2 → Instances → pulseflow-postgres → Connect`.
2. **In web browser → SSM Session Manager → Connect**.
3. Открывается терминал Linux в браузере.

Если подключение ещё недоступно, проверить IAM profile, публичный IP и исходящий доступ в интернет, обновить страницу после инициализации EC2.

## Результат

EC2 создана, подключение через Session Manager успешно. Тип EC2 и фактический приватный IP следует сверить в Details; прохождение 2/2 проверок отдельно не подтверждено.

Следующий этап: Docker, Docker Compose и запуск PostgreSQL из `infra/runtime/postgres/compose.yaml`. Docker уже установлен командой `sudo dnf install -y docker`; его запуск и автозапуск пока не подтверждены.
