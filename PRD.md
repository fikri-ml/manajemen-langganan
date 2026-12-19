# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# OpenDonasi Platform

**Version:** 2.0  
**Status:** Product & Architecture Baseline  
**Product Type:** Digital Platform for Social Organizations  
**Development Model:** Single Codebase – Independent Deployment  
**Architecture:** Modular Architecture + MVCRS  
**Backend:** Laravel 13  
**Frontend:** React + Inertia.js  
**Database:** MySQL  
**UI:** Tailwind CSS + shadcn/ui  

---

# 1. Executive Summary

OpenDonasi adalah platform digital untuk membantu yayasan, masjid, pesantren, sekolah, lembaga sosial, dan organisasi nonprofit mengelola aktivitas digital dan operasional organisasi dalam satu sistem.

OpenDonasi tidak menggunakan model SaaS multi-tenant sebagai model utama.

Setiap organisasi mendapatkan:

* Website sendiri
* Domain sendiri
* Database sendiri
* Branding sendiri
* Administrator sendiri
* Konfigurasi sendiri
* Data sendiri
* Landing page sendiri

Namun seluruh client menggunakan **satu source code / repository OpenDonasi Core**.

Konsep utama:

> **One Codebase, Multiple Independent Websites.**

Dengan model ini, OpenDonasi dapat dijual dengan harga lebih terjangkau dibandingkan pengembangan software custom dari nol, sementara setiap organisasi tetap mendapatkan website yang dapat dikonfigurasi sesuai identitas dan kebutuhan mereka.

---

# 2. Product Vision

Membangun platform digital yang memungkinkan organisasi sosial mengelola:

1. Website
2. Donasi
3. Donatur / CRM
4. Keuangan
5. Penyaluran
6. Komunikasi
7. Reporting

dalam satu platform yang modular, fleksibel, dan dapat dikembangkan sesuai kebutuhan masing-masing organisasi.

---

# 3. Product Positioning

OpenDonasi bukan diposisikan sebagai:

> SaaS aplikasi donasi multi-tenant.

OpenDonasi diposisikan sebagai:

> **Platform Digital untuk Mengelola Website, Donasi, Donatur, Keuangan, dan Penyaluran Organisasi Sosial.**

Target utama:

* Yayasan
* Lembaga sosial
* Masjid
* Pesantren
* Sekolah
* Lembaga kemanusiaan
* Organisasi nonprofit

---

# 4. Problem Statement

Organisasi sosial memiliki kebutuhan yang berbeda-beda.

Permasalahan umum:

### 4.1 Website

Website custom dari nol membutuhkan biaya besar dan waktu pengembangan panjang.

### 4.2 Donasi

Banyak organisasi masih mengelola donasi melalui:

* Transfer manual
* Spreadsheet
* WhatsApp
* Rekap manual

### 4.3 CRM

Data donatur sering hanya menjadi daftar nama tanpa riwayat hubungan dan aktivitas.

### 4.4 Keuangan

Data donasi dan pengeluaran sering belum terintegrasi dengan pencatatan keuangan.

### 4.5 Penyaluran

Organisasi membutuhkan pencatatan:

* Program
* Penerima manfaat
* Dana yang digunakan
* Lokasi
* Waktu
* Bukti penyaluran

### 4.6 Branding

Setiap organisasi memiliki identitas dan kebutuhan tampilan yang berbeda.

Karena itu, sistem harus dapat memberikan fleksibilitas tanpa membuat developer harus membangun aplikasi baru dari awal.

---

# 5. Product Principle

OpenDonasi mengikuti prinsip:

### 5.1 Independent

Setiap client memiliki website dan database sendiri.

### 5.2 Modular

Fitur dibagi berdasarkan business domain.

### 5.3 Configurable

Perbedaan antar client sebisa mungkin diselesaikan melalui konfigurasi.

### 5.4 Extensible

Fitur khusus dapat ditambahkan sebagai module.

### 5.5 Maintainable

Satu codebase digunakan untuk seluruh client.

### 5.6 Upgradeable

Core application dapat dikembangkan dan diperbarui secara terkontrol.

### 5.7 Affordable

Efisiensi pengembangan dapat diteruskan kepada client melalui harga yang lebih terjangkau.

---

# 6. Deployment Model

OpenDonasi menggunakan model:

> **Single Codebase + Independent Deployment + Independent Database**

Contoh:

```text
                    OPENDONASI REPOSITORY
                             |
          +------------------+------------------+
          |                  |                  |
          ▼                  ▼                  ▼
      Deployment A      Deployment B      Deployment C
          |                  |                  |
          ▼                  ▼                  ▼
       Yayasan A          Masjid B        Pesantren C
          |                  |                  |
          ▼                  ▼                  ▼
        DB-A               DB-B               DB-C
```

Setiap deployment memiliki:

* Application
* Database
* Storage
* Domain
* `.env`
* Configuration
* Branding

Tidak ada tenant switching pada runtime.

Tidak ada kewajiban menggunakan multi-tenancy package.

---

# 7. Repository Strategy

Repository hanya satu:

```text
OpenDonasi Repository
```

Seluruh client menggunakan source code dari repository tersebut.

Contoh:

```text
Git Repository
      |
      +── Client A
      +── Client B
      +── Client C
      +── Client D
```

Client tidak dibuatkan repository berbeda kecuali terdapat kebutuhan khusus yang benar-benar diperlukan.

---

# 8. Technology Stack

## Backend

* Laravel 13
* PHP 8.2+
* MySQL

## Frontend

* React
* Inertia.js
* Vite

## UI

* Tailwind CSS
* shadcn/ui

## Infrastructure

* Linux
* Nginx
* MySQL
* Redis
* Supervisor

Redis dan queue digunakan jika diperlukan oleh fitur seperti:

* Notification
* Email
* WhatsApp
* Payment processing
* Background jobs

---

# 9. Architecture

OpenDonasi menggunakan:

> **Modular Architecture + MVCRS**

MVCRS:

* Model
* View
* Controller
* Repository
* Service

Business code utama ditempatkan di:

```text
Modules/
```

yang sejajar dengan:

```text
app/
```

---

# 10. High-Level Project Structure

```text
opendonasi/
│
├── app/
│   └── Application Infrastructure
│
├── Modules/
│
│   ├── Administrator/
│   ├── Organization/
│   │
│   ├── Fundraising/
│   │   ├── Campaign/
│   │   ├── Donation/
│   │   └── Payment/
│   │
│   ├── CRM/
│   │   ├── Donor/
│   │   ├── Contact/
│   │   ├── Interaction/
│   │   ├── Tag/
│   │   └── Segmentation/
│   │
│   ├── Finance/
│   │   ├── Account/
│   │   ├── Transaction/
│   │   ├── Income/
│   │   ├── Expense/
│   │   ├── Budget/
│   │   └── Report/
│   │
│   ├── Distribution/
│   │   ├── Program/
│   │   ├── Beneficiary/
│   │   ├── Distribution/
│   │   └── Report/
│   │
│   ├── CMS/
│   ├── Notification/
│   ├── Analytics/
│   └── Reporting/
│
├── resources/
├── routes/
├── database/
├── config/
└── public/
```

---

# 11. MVCRS Module Structure

Setiap module mengikuti struktur:

```text
Module/
│
├── Models/
├── Views/
├── Controllers/
├── Repositories/
├── Services/
├── Requests/
├── Routes/
├── Database/
│   ├── Migrations/
│   └── Seeders/
├── Resources/
│   └── js/
│       ├── Pages/
│       └── Components/
└── Providers/
```

Karena frontend menggunakan React + Inertia, View direpresentasikan oleh React Page.

---

# 12. MVCRS Responsibility

## Model

Bertanggung jawab terhadap:

* Entity
* Database relationship
* Attribute casting
* Model behavior

## View

React/Inertia page dan component.

## Controller

Bertanggung jawab terhadap:

* Request handling
* Authorization
* Memanggil service
* Response/redirect

Controller tidak boleh menjadi tempat business logic utama.

## Repository

Bertanggung jawab terhadap:

* Data access
* Complex queries
* Reusable queries
* Database abstraction bila diperlukan

## Service

Tempat utama business logic.

Contoh:

```text
DonationService
    |
    +── Create donation
    +── Create payment
    +── Update donor
    +── Create finance transaction
    +── Send notification
```

---

# 13. Core Business Modules

OpenDonasi memiliki empat domain bisnis utama:

```text
1. Fundraising
2. CRM
3. Finance
4. Distribution
```

Supporting modules:

```text
Administrator
Organization
CMS
Notification
Analytics
Reporting
```

---

# 14. Module: Administrator

Mengelola user internal organisasi.

Fitur:

* Login
* Logout
* User management
* Role
* Permission
* Profile
* Password
* Activity log

Role default:

```text
Owner
Administrator
Finance
Content Manager
Verification Officer
```

Role dapat dikembangkan sesuai kebutuhan.

---

# 15. Module: Organization

Mengelola identitas organisasi.

Data:

* Organization name
* Logo
* Favicon
* Description
* Address
* Phone
* WhatsApp
* Email
* Website
* Social media
* Legal information
* Bank information

---

# 16. Branding & Theme Management

Setiap client dapat mengatur tampilan website melalui admin.

## Logo

Admin dapat mengatur:

* Main logo
* Mobile logo
* Footer logo
* Favicon
* Open Graph image

## Color

Admin dapat mengatur:

* Primary color
* Secondary color
* Accent color
* Background
* Text color

Sistem menyediakan color picker.

Contoh:

```text
Primary:
#2563EB

Secondary:
#0F172A
```

## Typography

Jika diperlukan:

* Font family
* Heading style
* Body style

## Theme

Admin dapat memilih konfigurasi tampilan yang tersedia tanpa mengubah source code.

---

# 17. Page Builder

OpenDonasi harus memiliki **visual page builder** untuk membuat dan mengatur landing page.

Tujuannya agar admin dapat membuat landing page tanpa membutuhkan developer.

---

## 17.1 Page Builder Concept

```text
Page Builder
│
├── Sections
│   ├── Hero
│   ├── Campaign
│   ├── Statistics
│   ├── About
│   ├── Program
│   ├── Donation CTA
│   ├── Testimonials
│   ├── News
│   ├── Gallery
│   ├── FAQ
│   ├── Partner
│   └── Footer
│
└── Components
    ├── Text
    ├── Image
    ├── Button
    ├── Video
    ├── Card
    └── Custom HTML
```

---

# 18. Page Builder Features

Admin dapat:

* Membuat halaman
* Mengubah judul
* Mengubah slug
* Menambahkan section
* Menghapus section
* Mengurutkan section
* Drag & drop section
* Mengubah konten
* Mengubah gambar
* Mengubah warna
* Mengatur visibility
* Preview
* Publish
* Unpublish

---

# 19. Landing Page

Admin dapat membuat:

```text
Home
About
Campaign Landing Page
Program
Contact
Custom Page
```

Contoh homepage:

```text
Hero
↓
Campaign Unggulan
↓
Total Donasi
↓
Program
↓
Impact
↓
Testimonials
↓
News
↓
CTA
↓
Footer
```

Setiap section dapat diaktifkan atau dinonaktifkan.

---

# 20. Page Builder Data Model

Page builder tidak menyimpan HTML final sebagai satu blob saja.

Konten disimpan sebagai structured data.

Contoh konsep:

```json
{
  "sections": [
    {
      "type": "hero",
      "title": "Bersama Membantu Sesama",
      "image": "...",
      "button": {
        "text": "Donasi Sekarang",
        "url": "/donasi"
      }
    }
  ]
}
```

Hal ini memungkinkan section dirender menggunakan React component.

---

# 21. Module: Fundraising

Fundraising merupakan domain penggalangan dana.

Submodule:

```text
Fundraising/
├── Campaign
├── Donation
└── Payment
```

---

# 22. Campaign

Campaign merupakan program penggalangan dana.

Data:

* Title
* Slug
* Category
* Thumbnail
* Banner
* Description
* Target
* Start date
* End date
* Status
* SEO
* Payment settings

Status:

```text
Draft
Published
Paused
Completed
Archived
```

---

# 23. Donation

Mencatat transaksi donasi.

Data:

* Donation ID
* Campaign
* Donor
* Amount
* Payment method
* Payment provider
* Reference
* Status
* Anonymous flag
* Message
* Created at
* Paid at

Status:

```text
Pending
Processing
Paid
Failed
Cancelled
Expired
Refunded
```

---

# 24. Donation Flow

```text
Visitor
 ↓
Campaign
 ↓
Donate
 ↓
Donor Information
 ↓
Amount
 ↓
Payment Method
 ↓
Transaction
 ↓
Payment
 ↓
Callback
 ↓
Paid
 ↓
Finance
 ↓
CRM
 ↓
Notification
```

---

# 25. Payment

Payment menggunakan abstraction layer.

Provider dapat mencakup:

* Manual Transfer
* Tripay
* Flip
* Midtrans
* Provider lainnya

Interface:

```text
createTransaction()
checkTransaction()
handleCallback()
cancelTransaction()
refundTransaction()
```

Provider harus dibuat modular.

---

# 26. Manual Transfer

Flow:

```text
Donation
 ↓
Manual Transfer
 ↓
Invoice
 ↓
Bank Account
 ↓
Transfer
 ↓
Upload Proof
 ↓
Admin Verification
 ↓
Approve
 ↓
Paid
```

Admin dapat:

* Melihat transaksi
* Melihat bukti
* Approve
* Reject

---

# 27. Module: CRM

CRM menjadi pusat pengelolaan hubungan dengan donatur.

Struktur:

```text
CRM
│
├── Donor
├── Contact
├── Interaction
├── Tag
└── Segmentation
```

---

# 28. Donor Management

Data:

* Name
* Email
* WhatsApp
* Address
* Total donation
* Donation count
* First donation
* Last donation
* Average donation
* Tags
* Status

---

# 29. Donor Profile

Donor profile menampilkan:

```text
Profile
Donation History
Campaign History
Communication
Interaction
Notes
Tags
```

Contoh:

```text
Total Donation:
Rp15.000.000

Transactions:
12

Last Donation:
10 September 2026
```

---

# 30. Donor Segmentation

Sistem mendukung segmentasi:

```text
New Donor
Returning Donor
Regular Donor
Major Donor
Inactive Donor
Corporate Donor
```

Segmentasi dapat menggunakan rule berdasarkan data donor.

---

# 31. CRM Interaction

Mencatat interaksi:

* WhatsApp
* Email
* Phone
* Meeting
* Note
* Campaign interaction

Contoh:

```text
10 Sep 2026
WhatsApp
"Follow-up campaign Palestina"
```

---

# 32. Module: Finance

Finance menjadi pusat pencatatan keuangan organisasi.

Struktur:

```text
Finance
│
├── Account
├── Transaction
├── Income
├── Expense
├── Budget
└── Report
```

---

# 33. Account

Account dapat berupa:

* Cash
* Bank
* Payment gateway balance
* Other financial account

Contoh:

```text
Kas
BCA
Mandiri
BRI
QRIS
```

---

# 34. Financial Transaction

Semua transaksi keuangan harus memiliki sumber yang jelas.

Contoh sumber:

```text
Donation
Expense
Distribution
Transfer
Adjustment
Other Income
```

---

# 35. Income

Pemasukan dapat berasal dari:

* Donation
* Grant
* Sponsorship
* Other income

Contoh:

```text
Donation Campaign Ramadhan
Rp10.000.000
```

---

# 36. Expense

Pengeluaran:

* Operational
* Program
* Distribution
* Marketing
* Administration
* Other expense

---

# 37. Budget

Organisasi dapat membuat budget.

Contoh:

```text
Program Ramadhan

Budget:
Rp100.000.000

Realization:
Rp65.000.000

Remaining:
Rp35.000.000
```

---

# 38. Financial Reports

Minimal:

* Income report
* Expense report
* Cash report
* Bank report
* Budget vs realization
* Transaction report
* Donation financial report

---

# 39. Module: Distribution

Distribution digunakan untuk mengelola penyaluran dana/barang/bantuan.

Struktur:

```text
Distribution
│
├── Program
├── Beneficiary
├── Distribution
└── Report
```

---

# 40. Program

Program merupakan kegiatan organisasi.

Contoh:

```text
Bantuan Sembako
Beasiswa
Bantuan Bencana
Qurban
Ramadhan
Bantuan Kesehatan
```

Data:

* Program name
* Description
* Budget
* Start date
* End date
* Location
* Status
* Funding source

---

# 41. Beneficiary

Mencatat penerima manfaat.

Data dapat meliputi:

* Name
* Address
* Contact
* Category
* Family information
* Verification status
* Supporting documents

Kategori dapat dikonfigurasi oleh organisasi.

---

# 42. Distribution Transaction

Mencatat penyaluran.

Data:

* Program
* Beneficiary
* Date
* Location
* Amount
* Quantity
* Description
* Funding source
* Documentation
* Verification status

---

# 43. Distribution Flow

```text
Fundraising
    ↓
Donation
    ↓
Finance
    ↓
Program
    ↓
Budget
    ↓
Distribution
    ↓
Beneficiary
    ↓
Documentation
    ↓
Report
```

---

# 44. Relationship Donation – Finance – Distribution

Ketiga domain harus terintegrasi.

Contoh:

```text
Donation
Rp100.000.000
       ↓
Finance Income
Rp100.000.000
       ↓
Program Budget
Rp70.000.000
       ↓
Distribution
Rp60.000.000
       ↓
Remaining
Rp10.000.000
```

Sistem harus dapat melakukan tracing dari:

```text
Donation
→ Financial Transaction
→ Program
→ Distribution
→ Beneficiary
```

---

# 45. Module: CMS

CMS mengelola konten website.

Fitur:

* Pages
* Articles
* News
* Banner
* Menu
* Footer
* FAQ
* Gallery

CMS harus terintegrasi dengan Page Builder.

---

# 46. Module: Notification

Notification:

### Email

* Donation created
* Payment reminder
* Payment success
* Payment failed
* Manual transfer submitted
* Manual transfer approved/rejected

### WhatsApp

Jika provider tersedia:

* Donation confirmation
* Payment reminder
* Payment success
* Campaign notification
* CRM communication

Notification diproses menggunakan queue jika diperlukan.

---

# 47. Module: Analytics

Mendukung:

* Google Analytics
* Google Tag Manager
* Meta Pixel
* Meta Conversions API

Configuration disimpan per deployment/client.

---

# 48. Tracking Events

Minimal:

```text
PageView
ViewContent
DonateInitiated
AddPaymentInfo
Purchase
```

Purchase harus menggunakan transaction/reference ID.

Jika menggunakan Pixel + CAPI, sistem harus mendukung event deduplication.

---

# 49. Reporting

Reporting merupakan cross-module reporting.

Contoh:

### Fundraising

* Campaign performance
* Donation performance
* Donor performance

### CRM

* Donor growth
* Donor retention
* Donor segmentation

### Finance

* Income
* Expense
* Cash
* Bank
* Budget

### Distribution

* Program
* Beneficiary
* Distribution
* Budget realization

---

# 50. Dashboard

Dashboard utama:

```text
Total Donation
Total Donor
Active Campaign
Total Income
Total Expense
Cash Balance
Active Program
Total Distribution
```

Dashboard dapat menampilkan grafik:

* Donation trend
* Income vs expense
* Campaign performance
* Donor growth
* Distribution realization

---

# 51. Website Public

Public website minimal:

```text
Home
Campaign
Campaign Detail
Donation
About
Program
News
FAQ
Contact
Custom Pages
```

Homepage menggunakan Page Builder.

---

# 52. Responsive Design

Website wajib mendukung:

* Mobile
* Tablet
* Desktop

Prioritas:

> Mobile First

Admin dashboard juga harus responsive.

---

# 53. SEO

Setiap deployment mendukung:

* Meta title
* Meta description
* Open Graph
* Sitemap
* Robots.txt
* Canonical URL
* Campaign SEO
* Page SEO
* Article SEO

---

# 54. Security

Minimal:

* Authentication
* Authorization
* CSRF
* Validation
* XSS protection
* SQL injection protection
* Rate limiting
* Secure file upload
* Password hashing
* Payment callback verification
* Audit log
* Secret management

---

# 55. Audit Log

Aktivitas penting dicatat:

```text
User
Action
Module
Record
Old Value
New Value
IP
User Agent
Timestamp
```

Contoh:

* Login
* Create campaign
* Update campaign
* Approve donation
* Reject donation
* Create expense
* Approve distribution

---

# 56. Backup

Setiap deployment memiliki backup:

### Database

* Daily backup
* Retention configurable

### Storage

* Campaign images
* Organization assets
* Donation proof
* Documents
* Distribution documentation

---

# 57. Data Isolation

Karena setiap client memiliki database sendiri:

```text
Client A → DB A
Client B → DB B
Client C → DB C
```

Tidak ada data sharing antar client.

Hal ini memberikan:

* Data isolation
* Backup lebih sederhana
* Migration lebih terkontrol
* Client-specific customization lebih aman

---

# 58. Configuration Management

Konfigurasi client dibagi menjadi:

### Application Configuration

`.env`

Contoh:

```text
APP_URL
DB_DATABASE
MAIL_*
PAYMENT_*
WHATSAPP_*
META_*
```

### Business Configuration

Database.

Contoh:

```text
Organization
Branding
Bank
Payment Method
CMS
Page Builder
Notification
Analytics
```

---

# 59. Optional Modules

Setelah Core stabil, module tambahan dapat dibuat:

```text
Zakat
Wakaf
Fundraiser
Volunteer
Membership
Asset
Beneficiary Advanced
Program Management
Approval Workflow
```

Module tambahan tidak boleh merusak Core.

---

# 60. MVP

MVP harus fokus pada:

## Website

* Organization
* Branding
* Page Builder
* CMS
* Campaign
* Donation page

## Fundraising

* Campaign
* Donation
* Payment
* Manual transfer

## CRM

* Donor
* Donation history
* Basic segmentation

## Finance

* Account
* Income
* Expense
* Basic transaction
* Basic report

## Distribution

* Program
* Beneficiary
* Distribution
* Basic report

## Administrator

* User
* Role
* Permission
* Dashboard

---

# 61. Fitur yang Ditunda

Tidak masuk MVP:

* Zakat
* Wakaf
* Advanced fundraiser
* Volunteer
* Membership
* Mobile app
* Multi-language
* Multi-currency
* Advanced accounting
* Advanced workflow
* Advanced automation

---

# 62. MVP User Flow

## Donasi

```text
Visitor
 ↓
Landing Page
 ↓
Campaign
 ↓
Campaign Detail
 ↓
Donate
 ↓
Donor Information
 ↓
Payment
 ↓
Transaction
 ↓
Paid
 ↓
Finance
 ↓
CRM
 ↓
Notification
```

## Penyaluran

```text
Admin
 ↓
Program
 ↓
Budget
 ↓
Beneficiary
 ↓
Distribution
 ↓
Finance
 ↓
Documentation
 ↓
Report
```

---

# 63. Acceptance Criteria

MVP dianggap berhasil apabila:

1. Client dapat memiliki website sendiri.
2. Client dapat menggunakan domain sendiri.
3. Client memiliki database sendiri.
4. Admin dapat login.
5. Admin dapat mengatur logo.
6. Admin dapat mengatur warna website.
7. Admin dapat membuat landing page menggunakan Page Builder.
8. Admin dapat membuat campaign.
9. Campaign tampil di website.
10. Donatur dapat melakukan donasi.
11. Payment dapat diproses.
12. Manual transfer dapat diverifikasi.
13. Donor otomatis tercatat di CRM.
14. Transaksi donasi tercatat di Finance.
15. Admin dapat mencatat pengeluaran.
16. Admin dapat membuat program penyaluran.
17. Admin dapat mencatat beneficiary.
18. Admin dapat mencatat distribution.
19. Data penyaluran dapat dikaitkan dengan keuangan.
20. Dashboard menampilkan data utama.
21. Website responsive.
22. Data antar client tidak tercampur.
23. Source code tetap satu repository.
24. Deployment client baru dapat dilakukan menggunakan codebase yang sama.

---

# 64. Development Roadmap

## Phase 1 — Foundation

* Laravel 13
* React
* Inertia
* shadcn/ui
* Modular architecture
* MVCRS
* Authentication
* Role & permission
* Module loader
* Base configuration

## Phase 2 — Organization & Branding

* Organization
* Logo
* Favicon
* Color
* Theme
* Basic settings

## Phase 3 — CMS & Page Builder

* Pages
* Sections
* Components
* Drag & drop
* Preview
* Publish
* Landing page

## Phase 4 — Fundraising

* Campaign
* Donation
* Payment
* Manual transfer
* Payment gateway

## Phase 5 — CRM

* Donor
* Contact
* Interaction
* Tags
* Segmentation

## Phase 6 — Finance

* Account
* Income
* Expense
* Transaction
* Budget
* Financial reports

## Phase 7 — Distribution

* Program
* Beneficiary
* Distribution
* Documentation
* Reports

## Phase 8 — Notification

* Email
* WhatsApp
* Queue

## Phase 9 — Analytics

* Google Analytics
* GTM
* Meta Pixel
* CAPI

## Phase 10 — Deployment

* Production template
* Deployment documentation
* Backup
* Upgrade system
* Health check

---

# 65. Development Priority

Urutan pengembangan:

```text
1. Architecture
2. Module System
3. MVCRS Foundation
4. Authentication
5. Organization
6. Branding
7. Page Builder
8. CMS
9. Campaign
10. Donation
11. Payment
12. CRM
13. Finance
14. Distribution
15. Notification
16. Analytics
17. Reporting
18. Deployment
```

---

# 66. Development Rules

Developer wajib menjaga:

### No Client-Specific Hardcoding

Tidak diperbolehkan:

```php
if ($client === 'yayasan-a') {
    ...
}
```

Gunakan:

* Configuration
* Feature flag
* Module
* Permission
* Service
* Extension

---

# 67. Module Independence

Setiap module harus memiliki:

* Controller
* Service
* Repository
* Model
* Request
* Routes
* Migration
* React Pages
* React Components

Jika module tidak aktif, core application tetap dapat berjalan.

---

# 68. Cross Module Communication

Module tidak boleh saling mengakses database secara sembarangan.

Contoh:

```text
Donation
   ↓
DonationService
   ↓
Finance Service
```

Bukan:

```text
Donation Controller
   ↓
langsung query tabel Finance
```

Komunikasi antar module menggunakan:

* Service
* Interface
* Events
* Contracts

sesuai kebutuhan.

---

# 69. Example Business Flow

Ketika donasi berhasil:

```text
Payment
   ↓
DonationService
   ↓
Donation = Paid
   ↓
DonorService
   ↓
CRM updated
   ↓
FinanceService
   ↓
Financial Transaction
   ↓
NotificationService
   ↓
Donor Notification
```

Dengan demikian satu aktivitas dapat mengalir ke beberapa domain tanpa membuat module saling bergantung secara langsung.

---

# 70. Scalability

Target arsitektur:

```text
1 Repository
      ↓
1 Client
      ↓
10 Client
      ↓
50 Client
      ↓
100+ Client
```

Tanpa membuat repository berbeda untuk setiap client.

---

# 71. Commercial Model

OpenDonasi dapat dijual sebagai:

### Website + Platform

Client mendapatkan:

* Website
* Admin dashboard
* Donation system
* CRM
* Finance
* Distribution

### Add-on

Fitur tambahan dapat dijual terpisah:

* Zakat
* Wakaf
* Fundraiser
* Advanced CRM
* Advanced accounting
* Custom integration
* Custom report
* Custom workflow

### Recurring Revenue

* Hosting
* Domain
* Maintenance
* Support
* Backup
* WhatsApp
* Premium modules

---

# 72. Long-Term Product Direction

OpenDonasi diarahkan menjadi:

> **Operating Platform untuk organisasi sosial.**

Bukan hanya:

```text
Website Donasi
```

tetapi:

```text
Website
   +
Fundraising
   +
CRM
   +
Finance
   +
Distribution
   +
Reporting
```

---

# 73. Final Product Architecture

```text
                         OPENDONASI
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
          ▼                  ▼                  ▼
       WEBSITE            ADMIN APP          DATABASE
          │                  │                  │
          │         ┌────────┼────────┐         │
          │         │        │        │         │
          │         ▼        ▼        ▼         │
          │       CRM     FINANCE DISTRIBUTION  │
          │         │        │        │         │
          └─────────┴────────┴────────┴─────────┘
                             │
                         FUNDRAISING
                             │
                    Campaign / Donation
                             │
                          Payment
```

---

# 74. Final Technical Principle

OpenDonasi menggunakan:

```text
Single Repository
       +
Independent Deployment
       +
Independent Database
       +
Modular Architecture
       +
MVCRS
       +
Configuration Driven
       +
Optional Modules
```

Dengan prinsip:

> **Build Once, Deploy Many, Configure Per Organization, Extend Through Modules.**

---

# 75. Definition of Done

Fitur dianggap selesai apabila:

* Backend selesai
* Database migration selesai
* Repository/service architecture sesuai MVCRS
* Validation selesai
* Authorization selesai
* React UI selesai
* Responsive selesai
* Error handling selesai
* Audit/logging sesuai kebutuhan
* Testing dasar selesai
* Tidak ada hardcoded client-specific logic
* Dokumentasi tersedia
* Dapat digunakan pada deployment client baru

---

# 76. End Goal

OpenDonasi harus mampu membuat website organisasi baru dengan proses:

```text
New Client
    ↓
Deploy OpenDonasi
    ↓
Configure Organization
    ↓
Upload Logo
    ↓
Configure Color
    ↓
Build Landing Page
    ↓
Configure Bank
    ↓
Configure Payment
    ↓
Configure CRM
    ↓
Configure Finance
    ↓
Configure Distribution
    ↓
Connect Domain
    ↓
Go Live
```

Tanpa melakukan pengembangan aplikasi dari nol.

---

# 77. Product Statement

**OpenDonasi adalah platform digital modular yang membantu yayasan, masjid, pesantren, sekolah, dan organisasi sosial mengelola website, fundraising, donatur, keuangan, dan penyaluran dalam satu sistem.**

Setiap organisasi memiliki website, database, branding, dan konfigurasi sendiri, sementara seluruh sistem dibangun dan dipelihara menggunakan satu codebase OpenDonasi.

**One Codebase.  
One Platform.  
Independent Website for Every Organization.**
