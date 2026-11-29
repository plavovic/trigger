# Database schema

This document describes the database currently implemented by the app. The schema is managed with [Prisma](https://www.prisma.io/) and targets PostgreSQL.

Source of truth:

- `backend/prisma/schema.prisma`
- `backend/prisma/migrations/202609300001_initial/migration.sql`

## Entity relationship diagram

```mermaid
erDiagram
    User ||--o{ Session : has
    User ||--o{ Address : has
    User ||--o| Cart : owns
    User ||--o{ Order : places
    Category ||--o{ Product : contains
    Cart ||--o{ CartItem : contains
    Product ||--o{ CartItem : added_to
    Order ||--|{ OrderItem : contains
    Product o|--o{ OrderItem : referenced_by

    User {
        string id PK
        string email UK
        string passwordHash
        string firstName
        string lastName
        Role role
        datetime createdAt
        datetime updatedAt
    }
    Session {
        string id PK
        string tokenHash UK
        string userId FK
        datetime expiresAt
        datetime createdAt
    }
    Address {
        string id PK
        string userId FK
        string firstName
        string lastName
        string street
        string additionalAddress
        string postalCode
        string city
        string country
        datetime createdAt
        datetime updatedAt
    }
    Category {
        string id PK
        string name
        string slug UK
        datetime createdAt
        datetime updatedAt
    }
    Product {
        string id PK
        string name
        string slug UK
        string description
        decimal price
        int stock
        string imageUrl
        string categoryId FK
        boolean isActive
        datetime createdAt
        datetime updatedAt
    }
    Cart {
        string id PK
        string userId FK_UK
        datetime createdAt
        datetime updatedAt
    }
    CartItem {
        string id PK
        string cartId FK
        string productId FK
        int quantity
        datetime createdAt
        datetime updatedAt
    }
    Order {
        string id PK
        string userId FK
        OrderStatus status
        PaymentStatus paymentStatus
        decimal subtotal
        decimal shippingAmount
        decimal total
        string currency
        string paymentProvider
        string paymentReference UK
        string idempotencyKey
        datetime createdAt
        datetime updatedAt
    }
    OrderItem {
        string id PK
        string orderId FK
        string productId FK_NULL
        string productName
        decimal unitPrice
        int quantity
    }
```

`UK` means unique, `FK` means foreign key, and `PK` means primary key. `FK_NULL` is an optional foreign key.

## Enumerations

| Enum | Values | Usage |
| --- | --- | --- |
| `Role` | `CUSTOMER`, `ADMIN` | User permissions; defaults to `CUSTOMER`. |
| `OrderStatus` | `AWAITING_PAYMENT`, `PROCESSING`, `SHIPPED`, `CANCELLED` | Order fulfilment state; defaults to `AWAITING_PAYMENT`. |
| `PaymentStatus` | `PENDING`, `PAID`, `FAILED`, `REFUNDED` | Payment state; defaults to `PENDING`. |

## Tables

### `User`

Stores customer and administrator accounts. `email` is unique. A user can have multiple sessions, addresses, and orders, but at most one cart.

### `Session`

Stores hashed authentication tokens and their expiration time. Sessions belong to a user and are deleted automatically when that user is deleted.

Indexes: `userId`, `expiresAt`; unique index on `tokenHash`.

### `Address`

Stores saved shipping or billing address details for a user. `country` is a two-character code and defaults to `DE`.

### `Category`

Stores product categories. `slug` is unique and is used as the stable category identifier in URLs and queries.

### `Product`

Stores catalog products, prices, inventory, images, and active/inactive state. Every product belongs to one category. Products are soft-deleted by setting `isActive` to `false` in the application.

`price` uses `DECIMAL(12,2)` and `stock` defaults to `0`.

Indexes: `(categoryId, isActive)`, `(isActive, createdAt)`; unique index on `slug`.

### `Cart`

Stores one shopping cart per user. The unique `userId` constraint enforces the one-to-one relationship.

### `CartItem`

Associates products with carts and stores quantities. A product can occur only once in a cart; this is enforced by the unique constraint `(cartId, productId)`.

The database requires `quantity` to be between 1 and 99.

### `Order`

Stores a checkout snapshot and payment information. Orders belong to a user and contain one or more order items.

- Monetary fields use `DECIMAL(12,2)`.
- `currency` defaults to `EUR` and is constrained to `EUR`.
- `paymentReference` is optional but unique when present.
- `(userId, idempotencyKey)` is unique to prevent duplicate order creation.
- `total` must equal `subtotal + shippingAmount`.
- `subtotal`, `shippingAmount`, and `total` cannot be negative.

Indexes: `(userId, createdAt)`, `(paymentStatus, status)`.

### `OrderItem`

Stores the products and prices captured at the time an order was placed. `productName` and `unitPrice` are denormalized snapshots so historical orders remain readable even if a product changes later.

`productId` is optional. If the referenced product is deleted, it is set to `NULL`; the order item itself remains. The database requires `quantity` to be between 1 and 99 and `unitPrice` to be non-negative.

## Delete behavior

| Relationship | Behavior |
| --- | --- |
| User → Session | Cascade delete |
| User → Address | Cascade delete |
| User → Cart | Cascade delete |
| User → Order | Restrict delete |
| Category → Product | Restrict delete |
| Cart → CartItem | Cascade delete |
| Product → CartItem | Cascade delete |
| Order → OrderItem | Cascade delete |
| Product → OrderItem | Set product reference to `NULL` |

## Seed data

`backend/prisma/seed.ts` creates development catalog data only: the `Boilies`, `Pellets`, and `Additives` categories plus six example products. It does not create user accounts.
