# StockMate — Inventory & Order Management System

StockMate is a full-stack inventory and order management application built with **React (Vite + Tailwind CSS)**, **Spring Boot 3 (Java 17)**, and **MySQL 8.0+**.

---

## Project Structure

```text
StockMate/
├── backend/                  # Spring Boot REST API (Maven, Java 17)
│   └── src/main/
│       ├── java/com/stockmate/
│       │   ├── config/       # CORS configuration (allows http://localhost:5173)
│       │   ├── controller/   # Product & Order REST controllers
│       │   ├── dto/          # Request/response DTOs
│       │   ├── exception/    # Global exception handling & ApiError
│       │   ├── model/        # JPA entities (Product, Order, OrderItem, OrderStatus)
│       │   ├── repository/   # Spring Data JPA repositories
│       │   └── service/      # Business logic & transactional stock management
│       └── resources/
│           └── application.properties.example
├── database/
│   ├── schema.sql            # MySQL schema (products, orders, order_items)
│   └── seed.sql              # Sample products, orders, and order items
├── frontend/                 # React + Vite + Tailwind CSS + Axios + React Router
│   ├── .env.example
│   └── src/
│       ├── api/axios.js      # Centralized Axios client
│       ├── components/       # Layout, Modal, Toast
│       ├── pages/            # Dashboard, Inventory, Orders
│       └── utils/format.js   # Formatting & badge helpers
├── .gitignore
└── README.md
```

---

## Prerequisites

- **MySQL 8.0+** running locally
- **Java 17+** and **Maven 3.8+**
- **Node.js 18+** and **npm 9+**

---

## 1. Database Setup (MySQL)

Create the `stockmate` database, tables, and sample data using the SQL scripts in `/database`.

```bash
# 1. Create database and schema
mysql -u root -p < database/schema.sql

# 2. Load sample seed data (12 products, 5 orders, 10 order items)
mysql -u root -p < database/seed.sql
```

*(You can also open and run `database/schema.sql` followed by `database/seed.sql` directly in MySQL Workbench.)*

---

## 2. Backend Setup (Spring Boot)

1. Navigate to the backend folder and copy the example properties file:

   **Windows (PowerShell):**
   ```powershell
   cd backend
   Copy-Item src\main\resources\application.properties.example src\main\resources\application.properties
   ```

   **macOS / Linux:**
   ```bash
   cd backend
   cp src/main/resources/application.properties.example src/main/resources/application.properties
   ```

2. Open `backend/src/main/resources/application.properties` and set your local MySQL credentials:

   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/stockmate?useSSL=false&serverTimezone=UTC
   spring.datasource.username=YOUR_MYSQL_USERNAME
   spring.datasource.password=YOUR_MYSQL_PASSWORD
   ```

   > `application.properties` is listed in `.gitignore`, so your local credentials will not be committed.

3. Run the Spring Boot backend:

   ```bash
   mvn spring-boot:run
   ```

   The API will start at `http://localhost:8080/api`.

---

## 3. Frontend Setup (React + Vite)

1. Navigate to the frontend folder:

   ```bash
   cd frontend
   ```

2. *(Optional)* Copy `.env.example` to `.env` if your backend runs on a custom URL:

   **Windows (PowerShell):**
   ```powershell
   Copy-Item .env.example .env
   ```

   **macOS / Linux:**
   ```bash
   cp .env.example .env
   ```

   Default value in `src/api/axios.js`:
   ```env
   VITE_API_URL=http://localhost:8080/api
   ```

3. Install dependencies and start the development server:

   ```bash
   npm install
   npm run dev
   ```

   Open `http://localhost:5173` in your browser.

4. To create a production build:

   ```bash
   npm run build
   ```

---

## REST API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/products` | List products (supports `?search=` and `?category=`) |
| `GET` | `/api/products/low-stock?threshold=10` | List products with `stock_qty < threshold` |
| `GET` | `/api/products/categories` | List distinct product categories |
| `GET` | `/api/products/{id}` | Get a single product by ID |
| `POST` | `/api/products` | Create a new product |
| `PUT` | `/api/products/{id}` | Update an existing product |
| `DELETE` | `/api/products/{id}` | Delete a product (fails with `409 Conflict` if referenced by orders) |
| `GET` | `/api/orders` | List all orders with line items |
| `GET` | `/api/orders/{id}` | Get a single order by ID |
| `POST` | `/api/orders` | Place a new order (validates & deducts stock atomically) |
| `PATCH` | `/api/orders/{id}/status` | Update order status (`PLACED`, `SHIPPED`, `CANCELLED`) |

### Order Stock Behavior
- Placing an order locks each product row, validates available quantity, deducts stock, snapshots the unit price, and calculates `totalAmount` on the server.
- Changing an order's status to `CANCELLED` restores the ordered quantities back to inventory.
- Reopening a `CANCELLED` order back to `PLACED` or `SHIPPED` re-validates and re-deducts stock.
