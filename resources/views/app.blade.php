<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
	<head>
		@php($isAdminRoute = request()->is('dns-admin', 'dns-admin/*'))
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="csrf-token" content="{{ csrf_token() }}" />
		<title inertia>{{ config('app.name', 'SUBSENGINE // BILLING') }}</title>
		
		<!-- Google Fonts -->
		<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Inter:300,400,500,600,700" />
		
		@if ($isAdminRoute)
			<!-- Metronic Global Stylesheets -->
			<link href="/assets/plugins/global/plugins.bundle.css" rel="stylesheet" type="text/css" />
			<link href="/assets/css/style.bundle.css" rel="stylesheet" type="text/css" />
		@endif
		
		<!-- Inertia Head & Vite Assets -->
		@viteReactRefresh
		@vite(['resources/css/app.css', 'resources/js/app.jsx'])
		@inertiaHead
	</head>
	@if ($isAdminRoute)
		<body id="kt_app_body" data-kt-app-header-fixed="true" data-kt-app-header-fixed-mobile="true" data-kt-app-sidebar-enabled="true" data-kt-app-sidebar-fixed="true" data-kt-app-sidebar-hoverable="true" data-kt-app-sidebar-push-toolbar="true" data-kt-app-sidebar-push-footer="true" data-kt-app-aside-enabled="true" data-kt-app-aside-fixed="true" data-kt-app-aside-push-toolbar="true" data-kt-app-aside-push-footer="true" class="app-default">
			<!-- Theme mode setup -->
			<script>
				var defaultThemeMode = "light";
				var themeMode;
				if (document.documentElement) {
					if (document.documentElement.hasAttribute("data-bs-theme-mode")) {
						themeMode = document.documentElement.getAttribute("data-bs-theme-mode");
					} else {
						if (localStorage.getItem("data-bs-theme-mode") !== null) {
							themeMode = localStorage.getItem("data-bs-theme-mode");
						} else if (localStorage.getItem("data-bs-theme") !== null) {
							themeMode = localStorage.getItem("data-bs-theme");
						} else {
							themeMode = defaultThemeMode;
						}
					}
					if (themeMode === "system") {
						themeMode = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
					}
					document.documentElement.setAttribute("data-bs-theme", themeMode);
				}
			</script>
			
			@inertia

			<!-- Metronic Global Javascript -->
			<script src="/assets/plugins/global/plugins.bundle.js"></script>
			<script src="/assets/js/scripts.bundle.js"></script>
		</body>
	@else
		<body class="bg-[#FDF8EE] text-[#111111] antialiased">
			@inertia
		</body>
	@endif
</html>
