@extends('errors.layout')

@section('title', '419 - Sesi Halaman Berakhir | SUBSENGINE // BILLING')
@section('code', '419')
@section('svg_code', '419')

@section('badge', 'Opss.. • Sesi Telah Kedaluwarsa')

@section('headline')
    Sesi Anda telah berakhir, mari <span style="color:var(--primary)">segarkan kembali langkah kebaikan.</span>
@endsection

@section('message', 'Halaman tidak aktif dalam beberapa saat sehingga sesi keamanan telah berakhir. Silakan muat ulang (refresh) halaman untuk memperbarui token keamanan dan melanjutkan aktivitas Anda.')

@section('actions')
    <button type="button" onclick="window.location.reload()" class="btn btn-primary">
        <i class="fa-solid fa-arrows-rotate"></i> Muat Ulang Halaman
    </button>
    <a href="{{ url('/') }}" class="btn btn-light">
        <i class="fa-solid fa-house"></i> Ke Beranda
    </a>
    <button type="button" onclick="openDonateModal()" class="btn btn-danger-light">
        <i class="fa-solid fa-heart"></i> Salurkan Donasi Sekarang
    </button>
@endsection

