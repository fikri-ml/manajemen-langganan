import React, { useEffect, useRef, useState } from 'react';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';

export default function QuillEditor({
    value = '',
    onChange,
    placeholder = 'Tuliskan rincian cerita, latar belakang, dan alokasi dana campaign...',
    minHeight = '240px'
}) {
    const editorRef = useRef(null);
    const quillInstanceRef = useRef(null);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [isHtmlMode, setIsHtmlMode] = useState(false);
    const [htmlSource, setHtmlSource] = useState(value || '');
    const [selectedMedia, setSelectedMedia] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    useEffect(() => {
        if (!editorRef.current) return;

        if (!quillInstanceRef.current) {
            const quill = new Quill(editorRef.current, {
                theme: 'snow',
                placeholder,
                modules: {
                    toolbar: [
                        [{ 'font': [] }, { 'header': [1, 2, 3, 4, false] }],
                        ['bold', 'italic', 'underline', 'strike'],
                        [{ 'color': [] }, { 'background': [] }],
                        [{ 'script': 'super' }, { 'script': 'sub' }],
                        [{ 'header': 1 }, { 'header': 2 }],
                        ['blockquote', 'code-block'],
                        [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                        [{ 'indent': '-1' }, { 'indent': '+1' }],
                        [{ 'direction': 'rtl' }],
                        [{ 'align': [] }],
                        ['link', 'image', 'video'],
                        ['clean']
                    ]
                }
            });

            // Override standard image button with WebP server media upload
            const imageHandler = () => {
                const input = document.createElement('input');
                input.setAttribute('type', 'file');
                input.setAttribute('accept', 'image/*');
                input.click();

                input.onchange = async () => {
                    const file = input.files ? input.files[0] : null;
                    if (!file) return;

                    if (file.size > 2 * 1024 * 1024) {
                        if (typeof window !== 'undefined' && window.toastr) {
                            window.toastr.error('Ukuran file gambar tidak boleh lebih dari 2 MB.');
                        } else {
                            alert('Ukuran file gambar tidak boleh lebih dari 2 MB.');
                        }
                        return;
                    }

                    setIsUploading(true);
                    const formData = new FormData();
                    formData.append('image', file);

                    try {
                        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
                        const response = await fetch('/dns-admin/campaigns/upload-editor-image', {
                            method: 'POST',
                            headers: {
                                'X-CSRF-TOKEN': csrfToken,
                                'Accept': 'application/json',
                            },
                            body: formData,
                        });

                        if (response.ok) {
                            const result = await response.json();
                            if (result.url && quillInstanceRef.current) {
                                const range = quillInstanceRef.current.getSelection(true) || { index: quillInstanceRef.current.getLength() };
                                quillInstanceRef.current.insertEmbed(range.index, 'image', result.url);
                            }
                        } else {
                            let errorMsg = 'Gagal mengunggah gambar. Silakan coba lagi.';
                            try {
                                const errData = await response.json();
                                if (errData && errData.message) {
                                    errorMsg = errData.message;
                                }
                            } catch (e) {}

                            if (typeof window !== 'undefined' && window.toastr) {
                                window.toastr.error(errorMsg);
                            } else {
                                alert(errorMsg);
                            }
                        }
                    } catch (err) {
                        console.error('Editor image upload error:', err);
                        if (typeof window !== 'undefined' && window.toastr) {
                            window.toastr.error('Terjadi kesalahan saat mengunggah gambar.');
                        }
                    } finally {
                        setIsUploading(false);
                    }
                };
            };

            quill.getModule('toolbar').addHandler('image', imageHandler);
            quillInstanceRef.current = quill;

            if (value) {
                quill.clipboard.dangerouslyPasteHTML(value);
            }

            quill.on('text-change', () => {
                const html = quill.root.innerHTML;
                const cleanHtml = html === '<p><br></p>' ? '' : html;
                setHtmlSource(cleanHtml);
                if (onChange) {
                    onChange(cleanHtml);
                }
            });

            // Handle media selection (Images & Video Embeds)
            const handleMediaClick = (e) => {
                let target = e.target;
                if (!target) return;

                if (target.closest && target.closest('.ql-custom-header, .ql-toolbar, .ql-custom-action-btn, .btn')) {
                    return;
                }

                const videoElem = target.closest ? target.closest('.ql-video, iframe, video') : null;
                const imgElem = target.closest ? target.closest('img') : (target.tagName === 'IMG' ? target : null);

                if (videoElem) {
                    const actualElem = videoElem.tagName === 'IFRAME' ? videoElem : (videoElem.querySelector('iframe') || videoElem);
                    setSelectedMedia(actualElem);
                    return;
                }

                if (imgElem) {
                    setSelectedMedia(imgElem);
                    return;
                }

                setSelectedMedia(null);
            };

            document.addEventListener('click', handleMediaClick);

            return () => {
                document.removeEventListener('click', handleMediaClick);
            };
        }
    }, []);

    // Synchronize external value changes
    useEffect(() => {
        if (quillInstanceRef.current && !isHtmlMode) {
            const currentHtml = quillInstanceRef.current.root.innerHTML;
            const normalizedCurrent = currentHtml === '<p><br></p>' ? '' : currentHtml;
            const normalizedValue = value === '<p><br></p>' ? '' : (value || '');

            if (normalizedCurrent !== normalizedValue) {
                quillInstanceRef.current.clipboard.dangerouslyPasteHTML(normalizedValue);
            }
        }
        setHtmlSource(value || '');
    }, [value, isHtmlMode]);

    const toggleHtmlMode = () => {
        if (isHtmlMode) {
            if (quillInstanceRef.current) {
                quillInstanceRef.current.clipboard.dangerouslyPasteHTML(htmlSource || '');
            }
            setIsHtmlMode(false);
        } else {
            if (quillInstanceRef.current) {
                const html = quillInstanceRef.current.root.innerHTML;
                const cleanHtml = html === '<p><br></p>' ? '' : html;
                setHtmlSource(cleanHtml);
            }
            setIsHtmlMode(true);
        }
    };

    const handleSourceChange = (e) => {
        const val = e.target.value;
        setHtmlSource(val);
        if (onChange) {
            onChange(val);
        }
    };

    const setMediaSize = (sizeVal) => {
        if (!selectedMedia) return;

        const target = selectedMedia;
        const wrapper = target.closest && target.closest('.ql-video');

        let newWidth = sizeVal;
        if (sizeVal === 'custom') {
            const currentW = target.style.width || (wrapper ? wrapper.style.width : '100%');
            const inputW = prompt('Masukkan ukuran lebar media (misal: 450px, 600px, atau 50%):', currentW);
            if (!inputW) return;
            newWidth = inputW;
        }

        target.style.width = newWidth;
        target.style.height = 'auto';

        if (wrapper) {
            wrapper.style.width = newWidth;
            wrapper.style.height = 'auto';
        }

        if (quillInstanceRef.current) {
            const html = quillInstanceRef.current.root.innerHTML;
            setHtmlSource(html);
            if (onChange) {
                onChange(html);
            }
        }
    };

    const removeSelectedMedia = () => {
        if (!selectedMedia) return;
        const wrapper = selectedMedia.closest ? selectedMedia.closest('.ql-video') : null;
        if (wrapper) {
            wrapper.remove();
        } else {
            selectedMedia.remove();
        }
        setSelectedMedia(null);
        if (quillInstanceRef.current) {
            const html = quillInstanceRef.current.root.innerHTML;
            setHtmlSource(html);
            if (onChange) {
                onChange(html);
            }
        }
    };

    // Drag and Drop Server WebP Upload
    const handleDragOver = (e) => {
        e.preventDefault();
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        const files = e.dataTransfer ? e.dataTransfer.files : null;
        if (files && files.length > 0 && files[0].type.startsWith('image/')) {
            const file = files[0];
            if (file.size > 2 * 1024 * 1024) {
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.error('Ukuran file gambar tidak boleh lebih dari 2 MB.');
                } else {
                    alert('Ukuran file gambar tidak boleh lebih dari 2 MB.');
                }
                return;
            }

            setIsUploading(true);
            const formData = new FormData();
            formData.append('image', file);

            try {
                const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
                const response = await fetch('/dns-admin/campaigns/upload-editor-image', {
                    method: 'POST',
                    headers: {
                        'X-CSRF-TOKEN': csrfToken,
                        'Accept': 'application/json',
                    },
                    body: formData,
                });

                if (response.ok) {
                    const result = await response.json();
                    if (result.url && quillInstanceRef.current) {
                        const range = quillInstanceRef.current.getSelection(true) || { index: quillInstanceRef.current.getLength() };
                        quillInstanceRef.current.insertEmbed(range.index, 'image', result.url);
                    }
                } else {
                    let errorMsg = 'Gagal mengunggah gambar. Silakan coba lagi.';
                    try {
                        const errData = await response.json();
                        if (errData && errData.message) {
                            errorMsg = errData.message;
                        }
                    } catch (e) {}

                    if (typeof window !== 'undefined' && window.toastr) {
                        window.toastr.error(errorMsg);
                    } else {
                        alert(errorMsg);
                    }
                }
            } catch (err) {
                console.error('Drop image upload error:', err);
                if (typeof window !== 'undefined' && window.toastr) {
                    window.toastr.error('Terjadi kesalahan saat mengunggah gambar.');
                }
            } finally {
                setIsUploading(false);
            }
        }
    };

    return (
        <div className={`quill-editor-wrapper bg-white rounded-3 border border-gray-300 overflow-hidden shadow-xs ${isFullscreen ? 'position-fixed top-0 start-0 w-100 h-100 z-index-1080 rounded-0 d-flex flex-column' : ''}`}>

            <style>{`
                .ql-toolbar.ql-snow {
                    border: none !important;
                    border-bottom: 1px solid #e0e0e0 !important;
                    background-color: #f8f9fa;
                    padding: 8px 12px;
                    display: flex;
                    flex-wrap: wrap;
                    align-items: center;
                    gap: 2px;
                }
                .ql-toolbar.ql-snow .ql-formats {
                    margin-right: 8px !important;
                    display: inline-flex;
                    align-items: center;
                }
                .ql-container.ql-snow {
                    border: none !important;
                    font-family: inherit;
                    font-size: 0.95rem;
                }
                .ql-editor {
                    min-height: ${minHeight};
                    max-height: ${isFullscreen ? 'none' : '420px'};
                    overflow-y: auto;
                    line-height: 1.6;
                    color: #2b2b2b;
                }
                .ql-editor iframe.ql-video,
                .ql-editor iframe,
                .ql-editor video {
                    width: 100%;
                    aspect-ratio: 16 / 9;
                    height: auto !important;
                    max-width: 100%;
                    border-radius: 8px;
                    margin: 12px 0;
                    display: block;
                    border: none;
                    box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                    transition: outline 0.15s ease, width 0.2s ease;
                }
                .ql-editor span.ql-video {
                    display: block;
                    width: 100%;
                    max-width: 100%;
                    position: relative;
                    margin: 12px 0;
                }
                .ql-editor span.ql-video::after {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    z-index: 5;
                    background: rgba(0,0,0,0.01);
                    cursor: pointer;
                    border-radius: 8px;
                }
                .ql-editor img {
                    max-width: 100%;
                    height: auto;
                    border-radius: 8px;
                    margin: 8px 0;
                    display: inline-block;
                    cursor: pointer;
                    transition: outline 0.15s ease, width 0.2s ease;
                }
                .ql-editor img:hover, .ql-editor span.ql-video:hover iframe, .ql-editor iframe:hover {
                    outline: 3px solid #3e97ff;
                }
                .ql-snow .ql-picker.ql-font {
                    width: 110px;
                }
                .ql-snow .ql-picker.ql-header {
                    width: 100px;
                }
                .ql-custom-action-btn {
                    border: none;
                    background: transparent;
                    color: #4b5563;
                    padding: 4px 8px;
                    border-radius: 4px;
                    font-size: 12px;
                    font-weight: 600;
                    display: inline-flex;
                    align-items: center;
                    gap: 4px;
                    cursor: pointer;
                    transition: all 0.15s ease;
                }
                .ql-custom-action-btn:hover {
                    background-color: #eef3f7;
                    color: #2563eb;
                }
                .ql-custom-action-btn.active {
                    background-color: #3e97ff;
                    color: #ffffff;
                }
            `}</style>

            {/* Custom Header Bar with Media Resizer, Code & Maximize */}
            <div className="ql-custom-header d-flex align-items-center justify-content-between px-3 py-2 bg-light border-bottom border-gray-200">
                {/* Media Size Controls Bar */}
                <div className="d-flex align-items-center gap-1">
                    {isUploading && (
                        <span className="badge badge-light-primary fs-9 px-3 py-1 rounded-pill animate__animated animate__fadeIn">
                            <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                            Mengompres & Mengunggah Gambar ke Server WebP...
                        </span>
                    )}

                    {!isUploading && selectedMedia && (
                        <div className="d-flex align-items-center gap-1 bg-white border border-primary rounded-pill px-3 py-1 shadow-sm">
                            <span className="fs-9 fw-bold text-primary text-uppercase me-1 d-flex align-items-center">
                                <i className="ki-outline ki-video me-1"></i>
                                {selectedMedia.tagName === 'IMG' ? 'Ukuran Gambar:' : 'Ukuran Video:'}
                            </span>
                            <button type="button" className="btn btn-xs btn-light-primary fw-bold py-0 px-2 rounded-pill" onClick={() => setMediaSize('100%')}>100% (Full)</button>
                            <button type="button" className="btn btn-xs btn-light-primary fw-bold py-0 px-2 rounded-pill" onClick={() => setMediaSize('75%')}>75%</button>
                            <button type="button" className="btn btn-xs btn-light-primary fw-bold py-0 px-2 rounded-pill" onClick={() => setMediaSize('50%')}>50% (Half)</button>
                            <button type="button" className="btn btn-xs btn-light-primary fw-bold py-0 px-2 rounded-pill" onClick={() => setMediaSize('25%')}>25%</button>
                            <button type="button" className="btn btn-xs btn-primary fw-bold py-0 px-2 rounded-pill" onClick={() => setMediaSize('custom')}>Custom...</button>
                            <button type="button" className="btn btn-xs btn-light-danger fw-bold py-0 px-2 rounded-pill ms-2" onClick={removeSelectedMedia} title="Hapus Media">Hapus</button>
                        </div>
                    )}

                    {!isUploading && !selectedMedia && (
                        <span className="fs-9 text-muted fw-semibold">
                            <i className="ki-outline ki-information-2 me-1"></i> Klik gambar atau video di editor untuk mengubah ukuran (100%, 50%, custom)
                        </span>
                    )}
                </div>

                {/* Right Action Tools: Code & Maximize */}
                <div className="d-flex align-items-center gap-1">
                    <button
                        type="button"
                        className={`ql-custom-action-btn ${isHtmlMode ? 'active' : ''}`}
                        onClick={toggleHtmlMode}
                        title="Toggle HTML Source Code View"
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
                        {isHtmlMode ? 'Visual' : 'Code'}
                    </button>

                    <button
                        type="button"
                        className={`ql-custom-action-btn ${isFullscreen ? 'active' : ''}`}
                        onClick={() => setIsFullscreen(!isFullscreen)}
                        title={isFullscreen ? 'Keluar Maximize' : 'Maximize Editor'}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" /></svg>
                        {isFullscreen ? 'Restore' : 'Maximize'}
                    </button>
                </div>
            </div>

            {/* Editor Canvas Container */}
            <div
                className={`position-relative flex-grow-1 bg-white ${isFullscreen ? 'overflow-auto' : ''}`}
                onDragOver={handleDragOver}
                onDrop={handleDrop}
            >
                <div
                    ref={editorRef}
                    style={{ display: isHtmlMode ? 'none' : 'block' }}
                />
                {isHtmlMode && (
                    <textarea
                        className="form-control border-0 font-monospace fs-7 p-4 bg-light-subtle text-gray-800"
                        rows="14"
                        value={htmlSource}
                        onChange={handleSourceChange}
                        placeholder="<html>...</html>"
                        style={{ outline: 'none', resize: 'vertical', minHeight, height: '100%' }}
                    ></textarea>
                )}
            </div>

        </div>
    );
}
