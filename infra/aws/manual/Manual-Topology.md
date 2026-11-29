# PulseFlow | AWS EC2

## 1. Виртуальные машины и расширение

```mermaid
flowchart TB
    subgraph APP["Приложение · направление расширения"]
        direction LR
        A["VM 01<br/>HAProxy<br/>PulseFlow × 2"]
        E["VM 05 · +1 VM<br/>PulseFlow × 2"]
        F["VM 06 · +1 VM<br/>PulseFlow × 2"]
        A -.-> E -.-> F
    end
    subgraph INFRA["Общие сервисы"]
        direction LR
        B["VM 02<br/>RabbitMQ<br/>Redis"]
        C["VM 03<br/>PostgreSQL"]
        D["VM 04<br/>Prometheus<br/>Grafana"]
        B ~~~ C ~~~ D
    end
    APP ~~~ INFRA
    classDef future stroke-dasharray: 5 4
    class E,F future
```

Старт: VM 01–04. Расширение: VM 05, затем VM 06. Пунктир показывает добавление машин, а не сетевые соединения. HAProxy остаётся на VM 01.

## 2. Сеть и IP-адреса

```mermaid
flowchart TB
    PC["Local PC · k6"] -->|HTTP 80| LB["HAProxy · VM 01<br/>10.0.1.10"]
    subgraph API["PulseFlow · общий пул экземпляров"]
        direction LR
        A["VM 01<br/>10.0.1.10<br/>API × 2"]
        E["VM 05<br/>10.0.1.50<br/>API × 2"]
        F["VM 06<br/>10.0.1.60<br/>API × 2"]
        A ~~~ E ~~~ F
    end
    LB -->|HTTP| API
    API -->|AMQP 5672 · Redis 6379| B["VM 02<br/>10.0.1.20<br/>RabbitMQ + Redis"]
    API -->|TCP 5432| C["VM 03<br/>10.0.1.30<br/>PostgreSQL"]
    classDef future stroke-dasharray: 5 4
    class E,F future
```

VM 05 и VM 06 добавляются только при расширении. HAProxy обращается к локальным контейнерам по Docker DNS, к удалённым — по приватным IP и опубликованным HTTP-портам (предлагаемые: 8081 и 8082). k6 обращается к публичному адресу HAProxy, а не к его приватному IP.

## 3. Мониторинг

```mermaid
flowchart TB
    subgraph OBS["VM 04 · 10.0.1.40"]
        direction TB
        G["Grafana · 3000"] -->|Запросы к данным| P["Prometheus · 9090"]
    end
    P -->|Сбор метрик| TARGETS["VM 01, 02, 03<br/>+ VM 05, 06 при расширении"]
```

Prometheus опрашивает endpoints метрик / exporters; Grafana читает данные из Prometheus. Для этого мониторинг ещё нужно настроить.

## 4. Файлы для развёртывания

| VM | Файлы |
|---|---|
| 01 | `compose.yaml`, `haproxy.cfg`, `.env` |
| 02 | `compose.yaml`, `.env` |
| 03 | `compose.yaml`, `.env` |
| 04 | `compose.yaml`, `prometheus.yml`, Grafana datasource YAML |
| 05 / 06 | `compose.yaml`, `.env` |

Предварительный план: одна VPC, одна Availability Zone, subnet `10.0.1.0/24`. Все IP — предлагаемые приватные адреса, ещё не назначены в AWS. Compose и HAProxy для новой топологии нужно адаптировать; миграции PostgreSQL выполнить один раз перед запуском реплик. Секреты из `.env` не сохранять в публичном Git.
