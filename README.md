# Juniper Kitchen – CPAN 359 Sprint 3

**Delivery & Order Logistics System**
Course: CPAN 359 – Software Development Methodologies
Group 2: Clarance Leung
Credit: forked from Alaa Attia’s repository, with AI tools used for coding

---

## Overview

Juniper Kitchen is a full-stack food ordering and delivery web application built in a single Python file with a SQLite backend. Customers browse a menu, manage a cart, and track orders in by refreshing the page. Staff accept and prepare orders, assign drivers, and drivers mark deliveries complete — all without any external dependencies.

---

## Tech Stack

| Layer    | Technology                        |
|----------|-----------------------------------|
| Backend  | Python 3.10+ (stdlib `http.server` + `sqlite3`) |
| Database | SQLite (auto-created on first run) |
| Frontend | Vanilla HTML / CSS / JavaScript   |
| Assets   | Inline SVG food illustrations (`food.js`) |

---

## How to Run

```bash
# 1. Navigate to this folder
cd JuniperKitchen

# 2. Start the server
python3 app.py          # macOS / Linux
py -3 app.py            # Windows

# 3. Open in browser
# http://127.0.0.1:8765/
```

Sign in with one of the demo accounts below, or register a new customer account.

---

## Demo Accounts

See `DEMO_ACCOUNTS.txt` for credentials. Roles available: **Customer**, **Staff**, **Driver**.

---

## Project Files

| File              | Purpose                                      |
|-------------------|----------------------------------------------|
| `app.py`          | Python server – routes, business logic, SQLite |
| `index.html`      | Main HTML shell                              |
| `style.css`       | Application styles                           |
| `app.js`          | Front-end logic and UI rendering             |
| `food.js`         | SVG food illustrations for the menu          |
| `orders.sqlite3`  | Auto-created database (delete to reset)      |
| `DEMO_ACCOUNTS.txt` | Login credentials for all three roles      |

---

## Screenshots

### Authentication

| Login | Register |
|-------|----------|
| ![Login page](screenshots/01_login_page.png) | ![Register page](screenshots/02_register_page.png) |

---

### Customer Flow

**Menu**

![Customer menu](screenshots/03_customer_menu.png)

**Cart Management**

| Two items in cart | Increased quantity | After removing item |
|-------------------|--------------------|---------------------|
| ![Cart two items](screenshots/04_shopping_cart_two_items.png) | ![Increased quantity](screenshots/05_cart_increased_quantity.png) | ![After remove](screenshots/06_cart_after_removing_item.png) |

**Checkout**

| Cart ready for checkout | Delivery form (empty) | Delivery form (filled) |
|-------------------------|-----------------------|------------------------|
| ![Checkout](screenshots/07_cart_ready_for_checkout.png) | ![Delivery form empty](screenshots/08_delivery_form_empty.png) | ![Delivery form filled](screenshots/09_delivery_form_filled.png) |

| Order review | Order placed confirmation |
|--------------|--------------------------|
| ![Order review](screenshots/10_order_review_page.png) | ![Order confirmation](screenshots/11_order_placed_confirmation.png) |

**Order Tracking**

![Customer order tracking – placed](screenshots/12_customer_order_tracking_placed.png)

---

### Staff Flow

| Order desk | View placed order | Accept order |
|------------|------------------|--------------|
| ![Staff order desk](screenshots/13_staff_order_desk.png) | ![Staff views order](screenshots/14_staff_views_placed_order.png) | ![Staff accepted](screenshots/15_staff_accepted_order.png) |

| Mark preparing | Assign driver |
|----------------|---------------|
| ![Marked preparing](screenshots/16_staff_marked_preparing.png) | ![Assign driver dropdown](screenshots/17_staff_assign_driver_dropdown.png) |

---

### Driver Flow

| Assigned delivery view | Delivery details | Marked delivered |
|------------------------|-----------------|-----------------|
| ![Driver assigned](screenshots/19_driver_assigned_delivery_view.png) | ![Delivery details](screenshots/20_driver_delivery_details_view.png) | ![Marked delivered](screenshots/21_driver_marked_delivered.png) |

---

### Additional Scenarios

| Scenario 2: Two bowls + one soup | After removing soup | Rejected order (customer) |
|----------------------------------|---------------------|--------------------------|
| ![Two bowls one soup](screenshots/23_scenario2_two_bowls_one_soup.png) | ![After removing soup](screenshots/24_scenario2_after_removing_soup.png) | ![Rejected order](screenshots/25_customer_rejected_order.png) |

**Staff rejected view**

![Staff rejected view](screenshots/26_staff_rejected_view.png)

---

### Mobile

![Mobile order tracking](screenshots/27_mobile_order_tracking.png)

---

## Port Conflict

If port 8765 is in use:

```bash
PORT=8766 python3 app.py
# Then open http://127.0.0.1:8766/
```

## Database Reset

Delete `orders.sqlite3` to wipe all data. The four demo accounts are recreated automatically on the next startup.
