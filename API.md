# Plantshop API

Base URL: `http://localhost:3000/api`

Endpoint bertanda 🔒 butuh header `Authorization: Bearer <token>`.
Format response: `{ success, message, data, meta? }`.

## Auth
| Method | Path | Keterangan |
|---|---|---|
| POST | /auth/register | `name, email, password, phone?` |
| POST | /auth/login | `email, password` → `{ user, token }` |
| GET | /auth/me 🔒 | profil yang login |

## User
| Method | Path | Keterangan |
|---|---|---|
| PATCH | /users/me 🔒 | `name?, phone?` |
| PATCH | /users/me/password 🔒 | `oldPassword, newPassword` |
| GET | /users 🔒 admin | `?page&limit&search` |

## Alamat 🔒
| Method | Path | Keterangan |
|---|---|---|
| GET | /addresses | alamat milik sendiri |
| POST | /addresses | `recipientName, phone, province, city, postalCode, fullAddress, label?, district?, isDefault?` |
| PATCH | /addresses/:id | sebagian field |
| PATCH | /addresses/:id/default | jadikan alamat utama |
| DELETE | /addresses/:id | |

## Kategori
| Method | Path | Keterangan |
|---|---|---|
| GET | /categories | publik, ada `plantCount` |
| POST | /categories 🔒 admin | `name, description?` |
| PATCH | /categories/:id 🔒 admin | |
| DELETE | /categories/:id 🔒 admin | |

## Tanaman
| Method | Path | Keterangan |
|---|---|---|
| GET | /plants | publik. `?page&limit&search&categoryId&careLevel&lightNeeds&minPrice&maxPrice&sort=newest\|price_asc\|price_desc\|name` |
| GET | /plants/:id | publik |
| POST | /plants 🔒 admin | **multipart/form-data**: `name, price, stock?, latinName?, description?, size?, careLevel?, lightNeeds?, wateringFreq?, weightGram?, categoryId?, isActive?`, file `image` |
| PATCH | /plants/:id 🔒 admin | multipart, semua field opsional |
| DELETE | /plants/:id 🔒 admin | ikut hapus gambar di Cloudinary |

`careLevel`: mudah \| sedang \| susah. `lightNeeds`: teduh \| setengah \| full_sun.

## Keranjang 🔒
| Method | Path | Keterangan |
|---|---|---|
| GET | /cart | |
| POST | /cart | `plantId, quantity?` |
| PATCH | /cart/:id | `quantity` (id = id item keranjang) |
| DELETE | /cart/:id | |
| DELETE | /cart | kosongkan |

## Pesanan 🔒
| Method | Path | Keterangan |
|---|---|---|
| POST | /orders/checkout | `addressId, courier?, note?` |
| GET | /orders | `?page&limit&status` |
| GET | /orders/:id | |
| PATCH | /orders/:id/cancel | hanya status pending & belum upload bukti |
| PATCH | /orders/:id/complete | tandai diterima (status shipped) |

Status: `pending → paid → processing → shipped → completed` (bisa `cancelled`).

## Pembayaran (transfer manual) 🔒
| Method | Path | Keterangan |
|---|---|---|
| GET | /payments/info | info rekening |
| POST | /payments/:orderId/proof | multipart, file `proof` |
| PATCH | /payments/:orderId/confirm 🔒 admin | pending → paid |

## Admin 🔒 admin
| Method | Path | Keterangan |
|---|---|---|
| GET | /admin/dashboard | statistik, stok menipis, pesanan terbaru |
| GET | /admin/plants | semua tanaman termasuk nonaktif |
| GET | /admin/orders | `?page&limit&status&search` |
| GET | /admin/orders/:id | |
| PATCH | /admin/orders/:id/status | `status, courier?, trackingNumber?` |
