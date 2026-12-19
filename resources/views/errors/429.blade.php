@extends('errors.layout')

@section('title', '429 - Terlalu Banyak Permintaan | SUBSENGINE // BILLING')
@section('code', '429')
@section('svg_code', '429')

@section('badge', 'Opss.. • Terlalu Banyak Permintaan')

@section('headline')
    Mohon berhenti sejenak, <span style="color:var(--primary)">sistem sedang menstabilkan diri.</span>
@endsection

@section('message', 'Terlalu banyak permintaan diterima dalam waktu singkat. Mohon istirahat sejenak dan coba kembali dalam beberapa detik demi kestabilan dan kelancaran bersama.')

