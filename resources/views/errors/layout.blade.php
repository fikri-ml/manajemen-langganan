<!DOCTYPE html>
<html lang="id" class="h-full">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', 'Kendala Halaman | SUBSENGINE // BILLING')</title>
    <meta name="robots" content="noindex">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    @vite(['resources/css/app.css'])
    @yield('styles')
</head>

<body class="min-h-screen flex items-center justify-center bg-[#FDF8EE] p-4 text-[#111111] antialiased">
    <main class="w-full max-w-2xl">
        <section class="rounded-none border-2 border-[#111111] bg-[#FFFFFF] p-6 text-center shadow-[6px_6px_0px_#111111] sm:p-10">
            <div class="mb-4 inline-block border-2 border-[#111111] bg-[#F5D547] px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#111111]">
                @yield('badge', 'SUBSENGINE // BILLING • ERROR')
            </div>

            <div class="mb-2 font-mono text-6xl font-extrabold tracking-tight text-[#111111] sm:text-7xl">
                @hasSection('code')@yield('code')@else 404 @endif
            </div>

            <h1 class="mb-3 text-2xl font-bold tracking-tight text-[#111111] sm:text-3xl">
                @yield('headline', 'Halaman Tidak Ditemukan')
            </h1>

            <p class="mx-auto mb-7 max-w-lg text-sm font-medium leading-relaxed text-[#111111]/80 sm:text-base">
                @yield('message', 'Halaman atau endpoint yang Anda tuju tidak tersedia. Silakan kembali ke katalog produk atau portal klien.')
            </p>

            <div class="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                @section('actions')
                    <a href="{{ url('/') }}"
                        class="rounded-none inline-flex items-center justify-center border-2 border-[#111111] bg-[#F5D547] px-5 py-2.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#f2cc26] hover:shadow-[2px_2px_0px_#111111]">
                        Kembali ke Katalog
                    </a>
                    <a href="{{ url('/billing/portal') }}"
                        class="rounded-none inline-flex items-center justify-center border-2 border-[#111111] bg-[#7CE38B] px-5 py-2.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_#111111]">
                        Portal Klien
                    </a>
                    <a href="{{ url('/dns-admin') }}"
                        class="rounded-none inline-flex items-center justify-center border-2 border-[#111111] bg-[#FFFFFF] px-5 py-2.5 text-sm font-bold text-[#111111] shadow-[3px_3px_0px_#111111] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:bg-[#FDF8EE] hover:shadow-[2px_2px_0px_#111111]">
                        Admin Console
                    </a>
                @show
            </div>
        </section>
    </main>
    @yield('scripts')
</body>

</html>
