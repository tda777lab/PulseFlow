# PulseFlow — AWS Manual Deployment

## 1. Network

Region: **Frankfurt (`eu-central-1`)**.

### 1.1. VPC

`VPC → Your VPCs → Create VPC`

| Поле | Значение |
|---|---|
| Resources to create | VPC only |
| Name tag | `pulseflow-vpc` |
| IPv4 CIDR | `10.0.0.0/16` (manual input) |
| IPv6 CIDR | No IPv6 CIDR block |
| Tenancy | Default |

Нажать **Create VPC**. Дополнительные теги не нужны.

VPC — общая виртуальная сеть для наших машин.

### 1.2. Subnet

`VPC → Subnets → Create subnet`

| Поле | Значение |
|---|---|
| VPC | `pulseflow-vpc` |
| Subnet name | `pulseflow-subnet` |
| Availability Zone | `eu-central-1a` |
| IPv4 subnet CIDR | `10.0.1.0/24` |

Нажать **Create subnet**.

Subnet — подсеть, из которой EC2 получают приватные IP-адреса.

### 1.3. Internet Gateway

1. `VPC → Internet gateways → Create internet gateway`.
2. Name tag: `pulseflow-igw`.
3. Нажать **Create internet gateway**.
4. `Actions → Attach to VPC → pulseflow-vpc → Attach internet gateway`.

Проверка: статус **Attached**, VPC — `pulseflow-vpc`.

Internet Gateway нужен для доступа в интернет, например для скачивания Docker images.

### 1.4. Route Table

1. `VPC → Route tables`.
2. В **Filter by VPC** выбрать `pulseflow-vpc`. Если список пуст, обновить страницу (`Ctrl+F5`).
3. Открыть автоматически созданную таблицу с **Main = Yes**. Проверить VPC и маршрут `10.0.0.0/16 → local`.
4. Задать имя `pulseflow-rt`.
5. `Routes → Edit routes → Add route`.
6. В **новой** строке: Destination — `0.0.0.0/0`, Target — Internet Gateway, выбрать `pulseflow-igw`.
7. Нажать **Save changes**.

Ожидаемая таблица:

| Destination | Target | Status |
|---|---|---|
| `10.0.0.0/16` | local | Active |
| `0.0.0.0/0` | pulseflow-igw | Active |

Первый маршрут — внутри VPC, второй — для остальных IPv4-адресов. Маршрут `local` не изменять. Для прямого выхода EC2 в интернет через IGW также потребуется публичный IPv4 и разрешённый исходящий трафик.

### 1.5. Subnet association

`pulseflow-rt → Subnet associations`

Проверить, что `pulseflow-subnet` находится в **Subnets without explicit associations**. При **Main = Yes** она автоматически использует эту таблицу. Ничего менять не нужно.

### 1.6. Security Group

`VPC → Security Groups → Create security group`

| Поле | Значение |
|---|---|
| Security group name | `pulseflow-internal-sg` |
| Description | PulseFlow internal network access |
| VPC | `pulseflow-vpc` |
| Inbound rules | Пусто при создании |
| Outbound rules | All traffic, `0.0.0.0/0` |

Нажать **Create security group**.

Затем открыть созданную группу: `Inbound rules → Edit inbound rules → Add rule`.

| Type | Source | Source value |
|---|---|---|
| All traffic | Custom | `pulseflow-internal-sg` (сама группа) |

Нажать **Save rules**. Проверить, что правило сохранено.

Все EC2 с этой группой смогут общаться по приватным IP. Входящие соединения из интернета этим правилом не разрешены. Это упрощённая конфигурация для тестового стенда; доступ к HAProxy и Grafana настроим отдельно.

### Результат

```mermaid
flowchart TD
    IGW[Internet Gateway] --- RT[Route Table]
    subgraph VPC["pulseflow-vpc · 10.0.0.0/16"]
        RT --- SUB["pulseflow-subnet · 10.0.1.0/24"]
        SUB --- SG[Security Group для EC2]
    end
```

VPC, Subnet, Internet Gateway и Security Group созданы. Добавление маршрута подтверждено пользователем; статус обоих маршрутов после сохранения ещё не проверен на скриншоте. EC2 ещё не созданы.
