<!DOCTYPE html>
<html lang="id" xmlns="http://www.w3.org/1999/xhtml">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <meta name="x-apple-disable-message-reformatting">
    <meta name="color-scheme" content="light">
    <title>@yield('title', config('app.name', 'SUBSENGINE // BILLING'))</title>
    <!--[if mso]>
    <style>table, td, a { font-family: Arial, Helvetica, sans-serif !important; }</style>
    <![endif]-->
    <style>
        body {
            margin: 0;
            padding: 0;
            width: 100% !important;
            -webkit-text-size-adjust: 100%;
            -ms-text-size-adjust: 100%;
        }

        table {
            border-collapse: collapse;
            mso-table-lspace: 0;
            mso-table-rspace: 0;
        }

        img {
            border: 0;
            line-height: 100%;
            outline: none;
            text-decoration: none;
            -ms-interpolation-mode: bicubic;
        }

        a {
            text-decoration: none;
        }

        @media only screen and (max-width: 620px) {
            .container {
                width: 100% !important;
            }

            .px {
                padding-left: 20px !important;
                padding-right: 20px !important;
            }

            .stack {
                display: block !important;
                width: 100% !important;
                text-align: left !important;
            }

            .h1 {
                font-size: 22px !important;
            }
        }
    </style>
    @yield('styles')
</head>

@php
    // 1. Color Settings (from ColorTab.jsx / ColorSettingRepository)
    $headerBg = $navbar_bg_color ?? \App\Models\Setting::getValue('navbar_bg_color', '#FFFFFF');
    $contentBg = $body_bg_color ?? \App\Models\Setting::getValue('body_bg_color', '#F8FAFC');
    $footerBg = $footer_bg_color ?? \App\Models\Setting::getValue('footer_bg_color', '#0F172A');

    // Check header luminance for automatic contrast adaptation
    $isLightHeader = true;
    if (preg_match('/^#?([a-f0-9]{2})([a-f0-9]{2})([a-f0-9]{2})$/i', (string) $headerBg, $matches)) {
        $r = hexdec($matches[1]);
        $g = hexdec($matches[2]);
        $b = hexdec($matches[3]);
        $luminance = (0.299 * $r + 0.587 * $g + 0.114 * $b);
        $isLightHeader = $luminance > 165;
    }
    $headerBadgeStyle = $isLightHeader
        ? 'background-color:#f1f5f9; color:#475569; border:1px solid #e2e8f0;'
        : 'background-color:rgba(255,255,255,.18); color:#ffffff;';
    $headerBorder = $isLightHeader ? 'border-bottom:1px solid #eff2f5;' : '';

    // 2. Organization Profile Logo (from ProfileTab.jsx / ProfileSettingRepository)
    $appName = $app_name ?? \App\Models\Setting::getValue('org_brand_name', \App\Models\Setting::getValue('org_name', config('app.name', 'SUBSENGINE // BILLING')));
    $orgLogo = $org_logo ?? \App\Models\Setting::getValue('org_logo');

    if (!empty($orgLogo)) {
        if (str_starts_with($orgLogo, 'http://') || str_starts_with($orgLogo, 'https://') || str_starts_with($orgLogo, 'data:')) {
            $logoUrl = $orgLogo;
        } else {
            $logoUrl = asset('storage/' . ltrim($orgLogo, '/'));
        }
    } else {
        // Fallback to public/images/logo
        $fallbackLogo = $isLightHeader ? 'images/logo/odon_color.png' : 'images/logo/odon_white.png';
        $logoUrl = asset($fallbackLogo);
    }
@endphp

<body
    style="margin:0; padding:0; background-color:#f1f5f9; font-family:'Inter', Helvetica, Arial, sans-serif; color:#181c32;">

    <!-- Preheader (teks pratinjau di inbox) -->
    @hasSection('preheader')
        <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:#f1f5f9; font-size:1px; line-height:1px;">
            @yield('preheader')
        </div>
    @elseif(isset($preheader))
        <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:#f1f5f9; font-size:1px; line-height:1px;">
            {{ $preheader }}
        </div>
    @endif

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"
        style="background-color:#f1f5f9;">
        <tr>
            <td align="center" style="padding:32px 12px;">

                <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0"
                    style="width:600px; max-width:600px; box-shadow:0 10px 30px rgba(0,0,0,0.06); border-radius:10px; overflow:hidden;">

                    <!-- ================= 1. HEADER (Navbar Header Color & Logo) ================= -->
                    <tr>
                        <td class="px"
                            style="background-color:{{ $headerBg }}; border-radius:10px 10px 0 0; padding:22px 40px; {{ $headerBorder }}">
                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <!-- Logo kiri -->
                                    <td align="left" valign="middle">
                                        <a href="{{ $url_website ?? url('/') }}" style="text-decoration:none; display:inline-block;">
                                            <img src="{{ $logoUrl }}" alt="{{ $appName }}" height="38"
                                                style="height:38px; max-height:38px; max-width:220px; width:auto; border:0; display:block; outline:none; text-decoration:none;">
                                        </a>
                                    </td>
                                    <!-- Label kanan -->
                                    <td align="right" valign="middle" class="stack"
                                        style="font-size:12px; font-weight:600;">
                                        @hasSection('header_badge')
                                            <span style="{{ $headerBadgeStyle }} padding:6px 14px; border-radius:6px; display:inline-block;">
                                                @yield('header_badge')
                                            </span>
                                        @elseif(isset($header_badge))
                                            <span style="{{ $headerBadgeStyle }} padding:6px 14px; border-radius:6px; display:inline-block;">
                                                {{ $header_badge }}
                                            </span>
                                        @endif
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- ================= 2. CONTENT (Body Background Color) ================= -->
                    <tr>
                        <td class="px" style="background-color:{{ $contentBg }}; padding:40px 40px 32px;">
                            @hasSection('content')
                                @yield('content')
                            @elseif(isset($slot))
                                {{ $slot }}
                            @else
                                {!! $content ?? '' !!}
                            @endif
                        </td>
                    </tr>

                    <!-- ================= 3. FOOTER (Footer Background Color) ================= -->
                    <tr>
                        <td class="px" align="center"
                            style="background-color:{{ $footerBg }}; border-radius:0 0 10px 10px; padding:32px 40px;">

                            <!-- Sosial media -->
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0"
                                style="margin:0 auto 20px;">
                                <tr>
                                    @php
                                        $fb = $url_facebook ?? (\App\Models\Setting::getValue('org_social_facebook', '#'));
                                        $ig = $url_instagram ?? (\App\Models\Setting::getValue('org_social_instagram', '#'));
                                        $tt = $url_tiktok ?? (\App\Models\Setting::getValue('org_social_tiktok', '#'));
                                        $yt = $url_youtube ?? (\App\Models\Setting::getValue('org_social_youtube', '#'));
                                        $wa = $url_whatsapp ?? (\App\Models\Setting::getValue('org_whatsapp_cs', '#'));
                                    @endphp

                                    @if($fb && $fb !== '#')
                                    <td style="padding:0 4px;">
                                        <a href="{{ $fb }}" target="_blank"
                                            style="display:inline-block; width:36px; height:36px; line-height:36px; text-align:center; background-color:rgba(255,255,255,0.08); border-radius:8px; text-decoration:none;"
                                            title="Facebook">
                                            <img src="{{ asset('assets/media/svg/social-logos/facebook.svg') }}" width="18" height="18" alt="Facebook" style="display:inline-block; vertical-align:middle; width:18px; height:18px; border:0;">
                                        </a>
                                    </td>
                                    @endif

                                    @if($ig && $ig !== '#')
                                    <td style="padding:0 4px;">
                                        <a href="{{ $ig }}" target="_blank"
                                            style="display:inline-block; width:36px; height:36px; line-height:36px; text-align:center; background-color:rgba(255,255,255,0.08); border-radius:8px; text-decoration:none;"
                                            title="Instagram">
                                            <img src="{{ asset('assets/media/svg/social-logos/instagram.svg') }}" width="18" height="18" alt="Instagram" style="display:inline-block; vertical-align:middle; width:18px; height:18px; border:0;">
                                        </a>
                                    </td>
                                    @endif

                                    @if($tt && $tt !== '#')
                                    <td style="padding:0 4px;">
                                        <a href="{{ $tt }}" target="_blank"
                                            style="display:inline-block; width:36px; height:36px; line-height:36px; text-align:center; background-color:rgba(255,255,255,0.08); border-radius:8px; text-decoration:none;"
                                            title="TikTok">
                                            <img src="{{ asset('assets/media/svg/social-logos/tiktok.svg') }}" width="16" height="16" alt="TikTok" style="display:inline-block; vertical-align:middle; width:16px; height:16px; border:0;">
                                        </a>
                                    </td>
                                    @endif

                                    @if($yt && $yt !== '#')
                                    <td style="padding:0 4px;">
                                        <a href="{{ $yt }}" target="_blank"
                                            style="display:inline-block; width:36px; height:36px; line-height:36px; text-align:center; background-color:rgba(255,255,255,0.08); border-radius:8px; text-decoration:none;"
                                            title="YouTube">
                                            <img src="{{ asset('assets/media/svg/social-logos/youtube.svg') }}" width="18" height="18" alt="YouTube" style="display:inline-block; vertical-align:middle; width:18px; height:18px; border:0;">
                                        </a>
                                    </td>
                                    @endif

                                    @if($wa && $wa !== '#')
                                    <td style="padding:0 4px;">
                                        <a href="{{ str_starts_with($wa, 'http') ? $wa : 'https://wa.me/' . preg_replace('/[^0-9]/', '', $wa) }}" target="_blank"
                                            style="display:inline-block; width:36px; height:36px; line-height:36px; text-align:center; background-color:rgba(255,255,255,0.08); border-radius:8px; text-decoration:none;"
                                            title="WhatsApp">
                                            <img src="{{ asset('assets/media/svg/social-logos/whatsapp.svg') }}" width="18" height="18" alt="WhatsApp" style="display:inline-block; vertical-align:middle; width:18px; height:18px; border:0;">
                                        </a>
                                    </td>
                                    @endif
                                </tr>
                            </table>

                            @php
                                $alamat = $alamat_lembaga ?? \App\Models\Setting::getValue('org_address');
                                $namaLembaga = $nama_lembaga ?? $appName ?? config('app.name', 'SUBSENGINE // BILLING');
                                $tahun = $tahun ?? date('Y');
                            @endphp
                            @if($alamat)
                            <p style="margin:0 0 6px; font-size:12px; line-height:1.7; color:#7e8299;">
                                {{ $alamat }}
                            </p>
                            @endif
                            <p style="margin:0; font-size:12px; line-height:1.7; color:#7e8299;">
                                &copy; {{ $tahun }} {{ $namaLembaga }}. Semua hak dilindungi.<br>
                            </p>
                        </td>
                    </tr>

                </table>

            </td>
        </tr>
    </table>
</body>

</html>
