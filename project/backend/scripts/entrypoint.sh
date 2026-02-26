#!/bin/bash
set -e

echo "Waiting for PostgreSQL..."
while ! nc -z ${DB_HOST:-db} ${DB_PORT:-5432}; do sleep 1; done
echo "PostgreSQL is up!"

echo "Waiting for Redis..."
while ! nc -z ${REDIS_HOST:-redis} 6379; do sleep 1; done
echo "Redis is up!"

echo "Running migrations..."
python manage.py migrate --noinput

echo "Collecting static files..."
python manage.py collectstatic --noinput --clear 2>/dev/null || true

echo "Creating superuser..."
python manage.py shell << 'PYTHON'
from apps.users.models import User
if not User.objects.filter(email='admin@hyperlocal.com').exists():
    User.objects.create_superuser(
        email='admin@hyperlocal.com',
        password='Admin@123',
        first_name='Admin',
        last_name='User',
        role='admin'
    )
    print("Superuser created: admin@hyperlocal.com / Admin@123")
else:
    print("Superuser already exists")
PYTHON

echo "Loading sample data..."
python manage.py shell << 'PYTHON'
from apps.products.models import Category, Product, Inventory

categories_data = [
    {'name': 'Fruits & Vegetables', 'slug': 'fruits-vegetables', 'sort_order': 1},
    {'name': 'Dairy & Breakfast', 'slug': 'dairy-breakfast', 'sort_order': 2},
    {'name': 'Snacks & Munchies', 'slug': 'snacks-munchies', 'sort_order': 3},
    {'name': 'Cold Drinks & Juices', 'slug': 'cold-drinks-juices', 'sort_order': 4},
    {'name': 'Instant & Frozen', 'slug': 'instant-frozen', 'sort_order': 5},
    {'name': 'Tea & Coffee', 'slug': 'tea-coffee', 'sort_order': 6},
]
for c in categories_data:
    Category.objects.get_or_create(slug=c['slug'], defaults=c)

products_data = [
    {'name': 'Banana', 'slug': 'banana', 'price': 40, 'mrp': 50, 'unit': '1 dozen', 'category_slug': 'fruits-vegetables', 'is_featured': True, 'stock': 100},
    {'name': 'Apple', 'slug': 'apple', 'price': 120, 'mrp': 150, 'unit': '1 kg', 'category_slug': 'fruits-vegetables', 'is_featured': True, 'stock': 80},
    {'name': 'Amul Butter', 'slug': 'amul-butter', 'price': 55, 'mrp': 60, 'unit': '100g', 'category_slug': 'dairy-breakfast', 'is_featured': True, 'stock': 50},
    {'name': 'Lays Chips', 'slug': 'lays-chips', 'price': 20, 'mrp': 20, 'unit': '26g', 'category_slug': 'snacks-munchies', 'is_featured': True, 'stock': 200},
    {'name': 'Coca-Cola', 'slug': 'coca-cola', 'price': 40, 'mrp': 45, 'unit': '750ml', 'category_slug': 'cold-drinks-juices', 'is_featured': True, 'stock': 150},
    {'name': 'Maggi Noodles', 'slug': 'maggi-noodles', 'price': 14, 'mrp': 15, 'unit': '70g', 'category_slug': 'instant-frozen', 'is_featured': True, 'stock': 300},
    {'name': 'Tata Tea Premium', 'slug': 'tata-tea-premium', 'price': 85, 'mrp': 95, 'unit': '250g', 'category_slug': 'tea-coffee', 'is_featured': True, 'stock': 75},
    {'name': 'Tomato', 'slug': 'tomato', 'price': 30, 'mrp': 40, 'unit': '500g', 'category_slug': 'fruits-vegetables', 'is_featured': False, 'stock': 120},
]
for p in products_data:
    cat = Category.objects.get(slug=p['category_slug'])
    product, created = Product.objects.get_or_create(slug=p['slug'], defaults={
        'name': p['name'],
        'price': p['price'],
        'mrp': p['mrp'],
        'unit': p['unit'],
        'category': cat,
        'is_featured': p['is_featured'],
        'is_active': True,
    })
    Inventory.objects.get_or_create(product=product, defaults={'quantity': p['stock']})

print("Sample data loaded!")
PYTHON

echo "Starting server..."
exec daphne -b 0.0.0.0 -p 8000 config.asgi:application
