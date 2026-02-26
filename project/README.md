# 🚀 HyperLocal E-Commerce

A production-ready hyperlocal e-commerce application inspired by **Blinkit** and **Zepto**.

## 📋 Project Structure

```
hyperlocal-ecommerce/
├── backend/
│   ├── apps/
│   │   ├── users/          # Custom user model, JWT auth, addresses
│   │   ├── products/       # Products, categories, inventory management
│   │   ├── orders/         # Cart, orders, WebSocket consumers
│   │   ├── delivery/       # Delivery partners, assignments, status
│   │   └── payments/       # Razorpay integration, webhooks
│   ├── config/
│   │   ├── settings.py     # Production-ready Django settings
│   │   ├── urls.py         # URL routing
│   │   └── asgi.py         # ASGI + WebSocket routing
│   ├── scripts/
│   │   └── entrypoint.sh   # Docker entrypoint script
│   ├── requirements.txt
│   ├── manage.py
│   └── Dockerfile
├── frontend/
│   ├── app/
│   │   ├── page.tsx                  # Homepage
│   │   ├── auth/login/               # Login page
│   │   ├── auth/register/            # Register page
│   │   ├── products/                 # Product listing
│   │   ├── cart/                     # Cart page
│   │   ├── checkout/                 # Checkout + payment
│   │   ├── order-success/            # Order confirmation
│   │   ├── order-tracking/[id]/      # Real-time tracking
│   │   └── dashboard/
│   │       ├── admin/                # Admin panel
│   │       └── delivery/             # Delivery partner dashboard
│   ├── components/
│   │   ├── layout/Header.tsx
│   │   ├── home/
│   │   ├── products/ProductCard.tsx
│   │   ├── cart/FloatingCart.tsx
│   │   └── providers/
│   ├── lib/api.ts           # Axios API client with interceptors
│   ├── store/               # Zustand state management
│   │   ├── auth.ts
│   │   └── cart.ts
│   ├── types/index.ts       # TypeScript types
│   └── Dockerfile
├── nginx/nginx.conf         # Nginx reverse proxy config
├── docker-compose.yml
├── firebase.json
├── .firebaserc
├── .env.example
└── README.md
```

## 🚀 Quick Start

### With Docker (Recommended)

```bash
# 1. Copy environment file
cp .env.example .env
# Edit .env with your values

# 2. Start all services
docker-compose up --build

# Access:
# Frontend: http://localhost:3000
# API: http://localhost:8000/api
# Admin: http://localhost:8000/admin
# Credentials: admin@hyperlocal.com / Admin@123
```

### Without Docker

**Backend:**
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
# Set up .env file with DB settings
python manage.py migrate
daphne -b 0.0.0.0 -p 8000 config.asgi:application
```

**Frontend:**
```bash
cd frontend
npm install
# Create .env.local with NEXT_PUBLIC_API_URL, etc.
npm run dev
```

## 🔑 Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Description |
|----------|-------------|
| `SECRET_KEY` | Django secret key (50+ random chars) |
| `DB_PASSWORD` | PostgreSQL password |
| `RAZORPAY_KEY_ID` | From Razorpay Dashboard |
| `RAZORPAY_KEY_SECRET` | From Razorpay Dashboard |
| `NEXT_PUBLIC_API_URL` | Backend API URL |
| `NEXT_PUBLIC_WS_URL` | WebSocket URL (ws:// or wss://) |

## 📦 API Reference

### Auth
- `POST /api/auth/register/` - Register new user
- `POST /api/auth/login/` - Login (returns JWT tokens)
- `POST /api/auth/logout/` - Logout (blacklists refresh token)
- `POST /api/auth/token/refresh/` - Refresh access token
- `GET /api/auth/me/` - Get current user
- `GET/POST /api/auth/addresses/` - List/create addresses

### Products
- `GET /api/products/` - List products (supports ?search=, ?category=, ?min_price=, ?max_price=)
- `GET /api/products/{slug}/` - Product detail
- `GET /api/products/categories/` - All categories
- `GET /api/products/featured/` - Featured products

### Cart
- `GET /api/orders/cart/` - Get cart
- `POST /api/orders/cart/add/` - Add item `{product_id, quantity}`
- `PUT /api/orders/cart/items/{id}/` - Update quantity
- `DELETE /api/orders/cart/items/{id}/remove/` - Remove item

### Orders
- `POST /api/orders/create/` - Create order (validates stock, initiates payment)
- `GET /api/orders/` - Order history
- `GET /api/orders/{id}/` - Order detail

### Payments
- `POST /api/payments/razorpay/verify/` - Verify Razorpay payment signature

### Delivery Partner
- `GET /api/delivery/assignments/` - My assignments
- `POST /api/delivery/assignments/{id}/accept/` - Accept order
- `POST /api/delivery/assignments/{id}/status/` - Update delivery status

### WebSocket
- `ws://localhost:8000/ws/orders/{order_id}/` - Live order tracking

## 🎯 User Roles

| Role | Access |
|------|--------|
| `customer` | Browse, cart, checkout, track orders |
| `delivery_partner` | View assignments, update delivery status |
| `admin` | Full access + Django admin panel |

## ☁️ Deployment Guide

### Firebase (Frontend)

```bash
# Install Firebase CLI
npm install -g firebase-tools
firebase login

# Update .firebaserc with your project ID
# Edit firebase.json if needed

# Build and deploy
cd frontend
npm run build
npx next export  # For static export
firebase deploy --only hosting
```

### Google Cloud Run (Backend)

```bash
# Build and push Docker image
gcloud builds submit --tag gcr.io/YOUR_PROJECT/hyperlocal-backend ./backend

# Deploy to Cloud Run
gcloud run deploy hyperlocal-backend \
  --image gcr.io/YOUR_PROJECT/hyperlocal-backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars="SECRET_KEY=...,DB_PASSWORD=..."
```

### Production Checklist

- [ ] Change `SECRET_KEY` to a long random string
- [ ] Set `DEBUG=False`
- [ ] Configure `ALLOWED_HOSTS` with your domain
- [ ] Set up SSL/HTTPS
- [ ] Configure Razorpay production keys
- [ ] Set up proper database backups
- [ ] Configure Redis persistence
- [ ] Set up monitoring (Sentry, etc.)
- [ ] Review CORS settings
- [ ] Enable Django security settings

## 🔄 Inventory Logic

Stock is managed atomically to prevent overselling:

1. **Reserve**: When order is created, stock is reserved (not deducted)
2. **Confirm**: After successful payment, stock is deducted from inventory
3. **Release**: If payment fails or order cancelled, reservation is released

## 📱 Pages

| Page | Route | Auth Required |
|------|-------|---------------|
| Home | `/` | No |
| Login | `/auth/login` | No |
| Register | `/auth/register` | No |
| Products | `/products` | No |
| Cart | `/cart` | Yes |
| Checkout | `/checkout` | Yes |
| Order Success | `/order-success` | Yes |
| Order Tracking | `/order-tracking/[id]` | Yes |
| Admin Panel | `/dashboard/admin` | Admin only |
| Delivery Dashboard | `/dashboard/delivery` | Delivery partner only |

## 🛠️ Future Improvements

- Google Maps integration for real-time delivery tracking on map
- Push notifications (FCM)
- Product reviews and ratings
- Coupon/discount system
- Multi-store support
- Advanced analytics dashboard
- Scheduled deliveries
- Subscription orders
- WhatsApp order updates
