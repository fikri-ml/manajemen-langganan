@extends('errors.layout')

@section('title', ($exception ? $exception->getStatusCode() : 'Error') . ' - Kendala Halaman | SUBSENGINE // BILLING')
@section('code', $exception ? $exception->getStatusCode() : '400')
@section('svg_code', $exception ? $exception->getStatusCode() : '400')

@section('badge', 'Opss.. • Status ' . ($exception ? $exception->getStatusCode() : 'Error'))

@section('headline')
    Terjadi kendala halaman, namun <span style="color:var(--primary)">kebaikan Anda terus mengalir.</span>
@endsection

@section('message', $exception && $exception->getMessage() ? $exception->getMessage() : 'Halaman yang Anda tuju sedang mengalami kendala atau tidak dapat diproses. Silakan kembali ke beranda atau hubungi tim bantuan.')

