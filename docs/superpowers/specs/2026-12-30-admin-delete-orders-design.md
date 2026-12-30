# Admin — delete orders — design

2026-12-30

## Intent

Allow the store owner (admin) to permanently delete an order from the admin orders screen.

## Design

- `firestore.rules`: `orders/{orderId}` delete allowed only for admins (`isAdmin()`); customers and guests still cannot delete. Rules tests cover admin delete allowed and shopper delete of own order denied.
- `frontend/src/lib/orders.ts`: `deleteOrder(id)` calls Firestore `deleteDoc` on `orders/{id}`.
- Admin orders table: a Delete button per row asks for confirmation (`window.confirm`), calls `deleteOrder`, removes the row from the list (empty state returns when last order is gone), and shows a translated error alert if deletion fails.
- Deleting an order removes the order document only; product stock is not automatically restored (admins can adjust stock in the product form). Documented in `backend/README.md`.
- i18n keys EN/FR: `admin.deleteOrderConfirm`, `admin.deleteOrderLabel`, `admin.couldNotDeleteOrder`.
