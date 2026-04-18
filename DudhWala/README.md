# DudhWala - Milk Subscription App

A production-ready minimal MVP frontend for a milk subscription business.

## Tech Stack

- React (Vite)
- React Router DOM
- Plain CSS
- GraphQL (fetch API)
- Hasura GraphQL Backend

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create `.env` file with your Hasura credentials:
```
VITE_HASURA_URL=https://your-hasura-instance.hasura.app/v1/graphql
VITE_HASURA_ADMIN_SECRET=your-admin-secret-here
```

3. Run development server:
```bash
npm run dev
```

## Features

### Home Page
- Displays active products with pricing
- Navigate to Buy Now or Subscribe pages

### Buy Now Page
- One-time order placement
- Shopping cart with quantity controls
- Automatic delivery charge calculation:
  - Orders ≥ ₹100: FREE delivery
  - Orders < ₹100: ₹10 delivery charge
- Society selection from existing societies
- Order summary with total

### Subscribe Page
- Customer registration form
- Society selection from existing societies
- Product selection
- Recurring subscription creation

### Admin Page
- Add new societies
- Filter by society
- View all customers with society details
- View all one-time orders with delivery charges
- View all subscriptions with customer and product info

## Database Schema

The app expects the following Hasura tables:

### societies
- id (uuid, primary key)
- name (text)
- area (text)
- city (text)
- created_at (timestamp)

### customers
- id (uuid, primary key)
- name (text)
- phone (text, unique)
- society_id (uuid, FK → societies.id)
- flat_number (text)
- created_at (timestamp)

### products
- id (uuid, primary key)
- name (text)
- description (text)
- price_per_unit (numeric)
- unit (text)
- is_active (boolean)
- created_at (timestamp)

### subscriptions
- id (uuid, primary key)
- customer_id (uuid, FK → customers.id)
- product_id (uuid, FK → products.id)
- quantity (numeric)
- start_date (date)
- end_date (date, nullable)
- is_active (boolean)
- delivery_time (text)
- created_at (timestamp)

### orders (Updated Schema)
- id (uuid, primary key)
- customer_id (uuid, FK → customers.id)
- items (jsonb) - Array of order items
- total_amount (numeric)
- delivery_charge (numeric)
- delivery_date (date)
- status (text: pending/delivered/skipped)
- created_at (timestamp)

## Build

```bash
npm run build
```
