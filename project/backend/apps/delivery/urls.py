from django.urls import path
from . import views

urlpatterns = [
    path('profile/', views.DeliveryPartnerProfileView.as_view(), name='delivery-profile'),
    path('assignments/', views.my_assignments, name='my-assignments'),
    path('assignments/active/', views.active_assignment, name='active-assignment'),
    path('assignments/<int:assignment_id>/accept/', views.accept_order, name='accept-order'),
    path('assignments/<int:assignment_id>/status/', views.update_delivery_status, name='update-delivery-status'),
    path('availability/', views.toggle_availability, name='toggle-availability'),
]
