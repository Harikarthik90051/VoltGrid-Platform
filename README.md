# PS046: Distributed EV Charging Station & Grid Load Balancing Platform

**Course**: SOA Programming and Microservices  
**Student Name**: Kunduru Hari Karthik  
**Student ID**: 2400090051  
**Programme**: B.Tech. — CS&IT, K L University  
**Platform Name**: VoltGrid Infrastructure  

---

## 1. Project Overview & Architecture

VoltGrid Infrastructure is a distributed, enterprise-grade EV Charging Management & Grid Load Balancing platform built with Java 21, Spring Boot 3, Spring Cloud (Leyton / 2023.0.3), Eureka Service Discovery, Spring Cloud API Gateway, and an interactive modern web frontend.

The platform solves real-world EV infrastructure challenges:
1. High concurrency charging slot reservations with concurrency safeguards.
2. Microservice request routing with dynamic client-side load balancing.
3. Decoupled session tracking and automated invoice generation.
4. **Intelligent Grid Load Balancing**: Real-time substation transformer monitoring, adaptive load shedding, and overload prevention.

```
                      ┌────────────────────────────────────────┐
                      │          Interactive Frontend          │
                      │          (HTML5 / CSS / JS)            │
                      │               Port 3000                │
                      └───────────────────┬────────────────────┘
                                          │
                                          ▼
                      ┌────────────────────────────────────────┐
                      │        Spring Cloud API Gateway        │
                      │               Port 8080                │
                      └───────────────────┬────────────────────┘
                                          │
        ┌─────────────────────────────────┼─────────────────────────────────┐
        │                                 │                                 │
        ▼                                 ▼                                 ▼
┌─────────────────┐               ┌─────────────────┐               ┌─────────────────┐
│  User Service   │               │ Station Service │               │ Session Service │
│    Port 8081    │               │    Port 8082    │               │  & Grid Engine  │
│  (Auth & JWT)   │               │ (Slots & Tariffs│               │    Port 8083    │
└────────┬────────┘               └────────┬────────┘               └────────┬────────┘
         │                                 │                                 │
         └────────────────────────┬────────┴─────────────────────────────────┘
                                  ▼
                      ┌────────────────────────┐
                      │    Billing Service     │
                      │       Port 8084        │
                      │   (Invoices & Pay)     │
                      └───────────┬────────────┘
                                  │
                                  ▼
                      ┌────────────────────────┐
                      │ Eureka Discovery Server│
                      │       Port 8761        │
                      └────────────────────────┘
```

---

## 2. Microservice Components & Port Assignments

| Component | Port | Service ID | Role & Responsibilities |
|---|---|---|---|
| **Eureka Discovery Server** | `8761` | `DISCOVERY-SERVER` | Central service registry and instance health tracking. |
| **API Gateway** | `8080` | `API-GATEWAY` | Central gateway routing incoming requests via `lb://...` with CORS enabled. |
| **User Service** | `8081` | `USER-SERVICE` | User accounts, BCrypt passwords, role management (`ROLE_CUSTOMER`, `ROLE_ADMIN`), and signed JWT tokens. |
| **Station Service** | `8082` | `STATION-SERVICE` | Station profiles, charger types, slot availability, and transformer kW capacity limits. |
| **Session Service** | `8083` | `SESSION-SERVICE` | Charging lifecycle (`RESERVED` $\to$ `CHARGING` $\to$ `COMPLETED`), telemetry meter simulation, and **Grid Load Balancing**. |
| **Billing Service** | `8084` | `BILLING-SERVICE` | Automated invoices, duplicate invoice prevention (idempotency), GST tax calculation, and payment settlement. |
| **Frontend Dashboard** | `3000` | N/A | Responsive customer & administrator web application. |

---

## 3. Mathematical Formulas Implemented

### A. Dynamic Grid Load Balancing
$$\text{Remaining Capacity} = \text{Station Power Limit} - \text{Current Active Load}$$
$$\text{Current Active Load} = \sum P_{\text{allocated}} \quad \text{for all sessions in CHARGING status}$$

* **Optimal Capacity Allocation**: If $\text{Requested Power} \le \text{Remaining Capacity}$, allocate $100\%$ requested power.
* **Adaptive Load Shedding**: If $0 < \text{Remaining Capacity} < \text{Requested Power}$, allocate safe scaled power ($\text{Allocated} = \text{Remaining Capacity}$) to avoid grid blackouts.
* **Overload Protection Trigger**: If $\text{Remaining Capacity} \le 0$, request is rejected with `REJECTED_OVERLOAD` to prevent equipment failure.

### B. Charging Tariff & Invoice Calculation
$$\text{Base Energy Cost} = \text{Energy Consumed (kWh)} \times \text{Tariff Rate (₹/kWh)}$$
$$\text{Tax (GST 5\%)} = \text{Base Cost} \times 0.05$$
$$\text{Total Invoice Amount} = \text{Base Cost} + \text{Tax}$$

---

## 4. Pre-Seeded Demonstration Accounts & Data

### Authentication Accounts
- **Customer**: `karthik@voltgrid.com` / `karthik123` (`ROLE_CUSTOMER`)
- **Administrator**: `admin@voltgrid.com` / `admin123` (`ROLE_ADMIN`)

### Charging Stations Pre-Configured
1. **VoltGrid SuperCharge Hub - Hitec City** (Hyderabad) — 150 kW Fast DC, 8 slots, ₹18.00/kWh
2. **VoltGrid Tech Park Station - Gachibowli** (Hyderabad) — 240 kW Ultra-Fast DC, 6 slots, ₹20.00/kWh
3. **VoltGrid Highway Station - NH16** (Vijayawada) — 100 kW Fast DC, 4 slots, ₹16.50/kWh
4. **VoltGrid Campus EcoCharge - K L University** (Vaddeswaram) — 80 kW AC Level 2, 10 slots, ₹14.00/kWh

---

## 5. Quick Start Instructions

### Starting the Platform
You can start all microservices together using the included script:
```powershell
.\start-all.bat
```
Or start each service individually:
```powershell
# 1. Start Eureka Server
cd discovery-server && .\mvnw.cmd spring-boot:run

# 2. Start Services
cd station-service && .\mvnw.cmd spring-boot:run
cd user-service && .\mvnw.cmd spring-boot:run
cd session-service && .\mvnw.cmd spring-boot:run
cd billing-service && .\mvnw.cmd spring-boot:run

# 3. Start API Gateway
cd api-gateway && .\mvnw.cmd spring-boot:run

# 4. Start Frontend
python -m http.server 3000 --directory frontend
```

### Accessing the Web Application & Dashboards
- **Web Application**: [http://localhost:3000](http://localhost:3000)
- **API Gateway**: [http://localhost:8080](http://localhost:8080)
- **Eureka Service Registry**: [http://localhost:8761](http://localhost:8761)
- **H2 Databases (In-Memory)**: Accessible at `http://localhost:<service-port>/h2-console`

---

## 6. End-to-End Demonstration Guide

1. Open [http://localhost:3000](http://localhost:3000) in your web browser.
2. Sign in as **Customer** (`karthik@voltgrid.com`).
3. Click **Book Slot** on *VoltGrid SuperCharge Hub - Hitec City*. Enter vehicle details and click **Confirm Reservation**.
4. Navigate to **My Sessions**: Click **Start Charging**.
   - Notice the Grid Load Balancer allocates 50.0 kW dynamically.
5. Click **Simulate +5 kWh** to increment real-time telemetry pulses.
6. Click **Finish & Invoice**:
   - Power draw is immediately freed back to the electrical grid.
   - The station slot is automatically released.
   - An itemized invoice is generated with GST calculation.
7. Navigate to **Invoices** and click **Pay Now** to settle the charge via mock UPI.
8. Switch to **Grid Balancer & Admin**:
   - Observe live transformer gauges showing capacity limits vs current active load.
   - Click **Test Overload Protection** to demonstrate how high-draw electrical requests are mitigated to prevent grid trip.
