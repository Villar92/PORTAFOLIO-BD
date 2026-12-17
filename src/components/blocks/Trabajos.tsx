"use client";

import React, { useState, useEffect } from "react";
import { 
  Database, Upload, FileText, Eye, X, ChevronRight, Download, 
  Code, FileCode, Copy, Check, Globe, ExternalLink, RotateCw, 
  ZoomIn, ZoomOut, Maximize2, Image as ImageIcon, Sparkles
} from "lucide-react";

export function Trabajos({ isAdmin = false }: { isAdmin?: boolean }) {
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, any[]>>({});
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [deletingPaths, setDeletingPaths] = useState<Record<string, boolean>>({});
  const [loadingFiles, setLoadingFiles] = useState<boolean>(false);
  
  // Selected unit for the modal
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  
  // Category filter state per week: 'all' | 'pdf' | 'sql' | 'visual' | 'web'
  const [categoryFilter, setCategoryFilter] = useState<Record<string, 'all' | 'pdf' | 'sql' | 'visual' | 'web'>>({});

  // Categorizador de archivos para los apartados
  const categorizeFile = (fileOrName: any): 'pdf' | 'sql' | 'visual' | 'web' => {
    const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || '';
    if (fileOrName?.isLink || fileName.includes('.link.') || fileName.endsWith('.url')) {
      return 'web';
    }
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    if (['html', 'htm', 'url', 'webloc', 'xhtml'].includes(ext)) {
      return 'web';
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp', 'ico', 'tiff', 'avif'].includes(ext)) {
      return 'visual';
    }
    if (['sql', 'js', 'ts', 'py', 'java', 'cs', 'cpp', 'c', 'php', 'json', 'xml', 'css', 'sh', 'bat'].includes(ext)) {
      return 'sql';
    }
    return 'pdf';
  };

  // State for Add Link / Web Index Modal
  const [linkModalState, setLinkModalState] = useState<{
    actividadId: string;
    actividadNombre: string;
    title: string;
    url: string;
  } | null>(null);
  const [savingLink, setSavingLink] = useState(false);

  const handleOpenAddLinkModal = (actividadId: string, actividadNombre: string) => {
    if (!isAdmin) return;
    setLinkModalState({
      actividadId,
      actividadNombre,
      title: '',
      url: ''
    });
  };

  const handleSaveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkModalState) return;
    const { actividadId, title, url } = linkModalState;
    if (!url.trim()) {
      alert("Por favor ingresa la dirección URL.");
      return;
    }
    const cleanUrl = url.trim().startsWith('http://') || url.trim().startsWith('https://') 
      ? url.trim() 
      : `https://${url.trim()}`;

    setSavingLink(true);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actividadId,
          linkTitle: title.trim() || 'Página Web / Index',
          linkUrl: cleanUrl
        })
      });

      if (!res.ok) {
        let errorMsg = 'Error al registrar el enlace.';
        try {
          const errData = await res.json();
          if (errData.error) errorMsg = errData.error;
        } catch {}
        alert(errorMsg);
      } else {
        const resData = await res.json().catch(() => ({}));
        setLinkModalState(null);
        await loadFiles();
        if (resData?.file) {
          setUploadedFiles(prev => {
            const existing = prev[actividadId] || [];
            if (existing.some(f => f.path === resData.file.path)) return prev;
            return { ...prev, [actividadId]: [...existing, resData.file] };
          });
        }
      }
    } catch (err) {
      console.error("Error al registrar link:", err);
      alert("Error de red al guardar el enlace.");
    } finally {
      setSavingLink(false);
    }
  };
  
  // Preview file modal
  const [previewFile, setPreviewFile] = useState<{ url: string; name: string } | null>(null);
  const [codeContent, setCodeContent] = useState<string | null>(null);
  const [loadingCode, setLoadingCode] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [htmlViewMode, setHtmlViewMode] = useState<'render' | 'code'>('render');
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  
  // Image preview state
  const [imageZoom, setImageZoom] = useState<number>(1);
  const [imageLoading, setImageLoading] = useState<boolean>(true);

  // Manual download handler (triggered ONLY on user click)
  const handleDownloadFile = async (file: { url: string; name: string }) => {
    try {
      setDownloadingFile(file.name);
      const downloadEndpoint = file.url.includes('/api/files/raw')
        ? `${file.url}${file.url.includes('?') ? '&' : '?'}download=1`
        : file.url;

      const res = await fetch(downloadEndpoint);
      if (!res.ok) throw new Error('Error al descargar');
      const blob = await res.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error('Error al descargar:', err);
      const downloadEndpoint = file.url.includes('/api/files/raw')
        ? `${file.url}${file.url.includes('?') ? '&' : '?'}download=1`
        : file.url;
      const link = document.createElement('a');
      link.href = downloadEndpoint;
      link.download = file.name;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setTimeout(() => setDownloadingFile(null), 1000);
    }
  };

  // Load code / text when previewFile is text-based
  useEffect(() => {
    if (!previewFile) {
      setCodeContent(null);
      setCopiedCode(false);
      setHtmlViewMode('render');
      setImageZoom(1);
      setImageLoading(true);
      return;
    }

    setImageZoom(1);
    setImageLoading(true);

    const ext = previewFile.name.split('.').pop()?.toLowerCase() || '';
    const textExts = ['sql', 'html', 'htm', 'txt', 'json', 'js', 'ts', 'css', 'py', 'java', 'cs', 'cpp', 'c', 'php', 'xml', 'md', 'csv'];

    if (textExts.includes(ext)) {
      setLoadingCode(true);
      const localFile = (previewFile as any).file;
      if (localFile && typeof localFile.text === 'function') {
        localFile.text().then((text: string) => {
          setCodeContent(text);
          setLoadingCode(false);
        }).catch(() => {
          setCodeContent("No se pudo leer el archivo local.");
          setLoadingCode(false);
        });
      } else {
        fetch(previewFile.url)
          .then(res => res.text())
          .then(text => {
            setCodeContent(text);
            setLoadingCode(false);
          })
          .catch(() => {
            setCodeContent("No se pudo cargar el contenido del archivo.");
            setLoadingCode(false);
          });
      }
    }
  }, [previewFile]);

  const handleCopyCode = () => {
    if (codeContent) {
      navigator.clipboard.writeText(codeContent);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const getFileBadge = (fileOrName: any) => {
    const fileName = typeof fileOrName === 'string' ? fileOrName : fileOrName?.name || '';
    const isLink = fileOrName?.isLink || fileName.includes('.link.') || fileName.endsWith('.url');

    if (isLink) {
      return {
        icon: <ExternalLink className="w-4 h-4 text-emerald-400" />,
        bg: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
        label: 'LINK'
      };
    }

    const ext = fileName.split('.').pop()?.toLowerCase() || '';

    if (ext === 'html' || ext === 'htm') {
      return {
        icon: <Globe className="w-4 h-4 text-emerald-400" />,
        bg: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
        label: 'INDEX'
      };
    }
    if (ext === 'sql') {
      return {
        icon: <Database className="w-4 h-4 text-cyan-300" />,
        bg: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40',
        label: 'SQL'
      };
    }
    if (['js', 'ts', 'json', 'css', 'py', 'java', 'cs', 'cpp', 'c', 'php', 'xml', 'md'].includes(ext)) {
      return {
        icon: <FileCode className="w-4 h-4 text-purple-400" />,
        bg: 'bg-purple-500/20 text-purple-300 border border-purple-500/40',
        label: ext.toUpperCase()
      };
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(ext)) {
      return {
        icon: <ImageIcon className="w-4 h-4 text-emerald-400" />,
        bg: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40',
        label: 'IMG'
      };
    }
    if (ext === 'pdf') {
      return {
        icon: <FileText className="w-4 h-4 text-red-400" />,
        bg: 'bg-red-500/20 text-red-300 border border-red-500/40',
        label: 'PDF'
      };
    }
    if (['doc', 'docx'].includes(ext)) {
      return {
        icon: <FileText className="w-4 h-4 text-blue-400" />,
        bg: 'bg-blue-500/20 text-blue-300 border border-blue-500/40',
        label: 'DOC'
      };
    }
    if (['xls', 'xlsx'].includes(ext)) {
      return {
        icon: <FileText className="w-4 h-4 text-green-400" />,
        bg: 'bg-green-500/20 text-green-300 border border-green-500/40',
        label: 'XLS'
      };
    }
    if (['ppt', 'pptx'].includes(ext)) {
      return {
        icon: <FileText className="w-4 h-4 text-orange-400" />,
        bg: 'bg-orange-500/20 text-orange-300 border border-orange-500/40',
        label: 'PPT'
      };
    }
    if (['zip', 'rar', '7z'].includes(ext)) {
      return {
        icon: <FileText className="w-4 h-4 text-amber-400" />,
        bg: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
        label: 'ZIP'
      };
    }
    return {
      icon: <FileText className="w-4 h-4 text-cyan-400" />,
      bg: 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30',
      label: ext.toUpperCase() || 'FILE'
    };
  };

  // Close modal on Escape
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewFile(prev => {
          if (prev) return null;
          setSelectedUnitId(null);
          return null;
        });
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  // Fetch all files across all weeks with anti-cache
  const loadFiles = async (showLoading = false) => {
    if (showLoading) setLoadingFiles(true);
    try {
      const res = await fetch(`/api/files?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.files) setUploadedFiles(data.files);
      }
    } catch (e) {
      console.error("Error loading files", e);
    } finally {
      if (showLoading) {
        setTimeout(() => setLoadingFiles(false), 400);
      }
    }
  };

  useEffect(() => {
    loadFiles(true);
  }, []);

  const handleFileUpload = async (actividadId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.currentTarget;
    if (!isAdmin) {
      inputEl.value = '';
      return;
    }
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      const isHosted = typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname);

      for (const file of newFiles) {
        if (isHosted && file.size > 4.3 * 1024 * 1024) {
          const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
          alert(`El archivo "${file.name}" (${sizeMb} MB) supera el límite de 4.5 MB permitido por Vercel.\n\nPara subir archivos pesados, súbelo desde localhost (http://localhost:3000) y luego sincronízalo, o comprímelo por debajo de 4.3 MB.`);
          continue;
        }

        setUploading(prev => ({ ...prev, [`${actividadId}-${file.name}`]: true }));
        try {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('actividadId', actividadId);

          const res = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          });
          
          if (!res.ok) {
             let errorMsg = 'No se pudo completar la subida al servidor.';
             try {
               const errorData = await res.json();
               if (errorData.error) errorMsg = errorData.error;
             } catch {
               if (res.status === 413) {
                 errorMsg = 'El archivo es demasiado grande para Vercel (máx 4.5 MB).';
               }
             }
             alert(`Error al subir ${file.name}: ${errorMsg}`);
          } else {
             const resData = await res.json().catch(() => ({}));
             if (resData?.file) {
               setUploadedFiles(prev => {
                 const existing = prev[actividadId] || [];
                 if (existing.some(f => f.path === resData.file.path)) return prev;
                 return { ...prev, [actividadId]: [...existing, resData.file] };
               });
             }
             await loadFiles();
             if (resData?.file) {
               setUploadedFiles(prev => {
                 const existing = prev[actividadId] || [];
                 if (existing.some(f => f.path === resData.file.path)) return prev;
                 return { ...prev, [actividadId]: [...existing, resData.file] };
               });
             }
             if (resData?.warning) {
               alert(resData.warning);
             }
          }
        } catch (error: any) {
          console.error("Error de red:", error);
          alert(`Error de red al subir ${file.name}`);
        } finally {
          setUploading(prev => ({ ...prev, [`${actividadId}-${file.name}`]: false }));
        }
      }
    }
    inputEl.value = '';
  };

  const handleRemoveFile = async (actividadId: string, fileOrIndex: any) => {
    if (!isAdmin) return;
    const fileToDelete = typeof fileOrIndex === 'number' 
      ? uploadedFiles[actividadId]?.[fileOrIndex]
      : fileOrIndex;

    if (!fileToDelete) return;
    const deleteKey = fileToDelete.path || fileToDelete.name;
    if (deletingPaths[deleteKey]) return;

    if (!confirm(`¿Estás seguro de que quieres eliminar ${fileToDelete.name}?`)) return;
    
    setDeletingPaths(prev => ({ ...prev, [deleteKey]: true }));
    try {
      const res = await fetch('/api/files', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          path: fileToDelete.path,
          sha: fileToDelete.sha
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        alert(`Error eliminando el archivo: ${errorData.error || 'Error desconocido'}`);
        return;
      }

      setUploadedFiles(prev => {
        const updatedFiles = (prev[actividadId] || []).filter(
          (f) => fileToDelete.path ? f.path !== fileToDelete.path : f.name !== fileToDelete.name
        );
        return {
          ...prev,
          [actividadId]: updatedFiles
        };
      });
      setPreviewFile(prev => (prev && prev.url === fileToDelete.url ? null : prev));
    } catch (err) {
      console.error("Error al eliminar", err);
      alert('Error de red al eliminar el archivo.');
    } finally {
      setDeletingPaths(prev => ({ ...prev, [deleteKey]: false }));
    }
  };

  const unidades = [
    {
      id: "u1",
      tabTitle: "UNIDAD I",
      numero: "01",
      titulo: "UNIDAD 01",
      concepto: "ARQUITECTURAS DE BASES DE DATOS Y CONFIGURACIÓN DEL ENTORNO CORPORATIVO.",
      actividades: [
        { id: "u1_s1", nombre: "Semana 1 — Formulación del Proyecto y Selección de la Arquitectura" },
        { id: "u1_s2", nombre: "Semana 2 — Despliegue y Configuración de Monitoreo de Datos (DBMS)" },
        { id: "u1_s3", nombre: "Semana 3 — Modelamiento Físico y Mecanismos de Integración" },
        { id: "u1_s4", nombre: "Semana 4 — Sustentación y Validación de la Infraestructura de Datos" }
      ]
    },
    {
      id: "u2",
      tabTitle: "UNIDAD II",
      numero: "02",
      titulo: "UNIDAD 02",
      concepto: "DESPLIEGUE Y CONFIGURACIÓN DE MOTORES DE DATOS",
      actividades: [
        { id: "u2_s5", nombre: "Semana 5 — Instalación y Despliegue DBMS" },
        { id: "u2_s6", nombre: "Semana 6 — Configuración de Parámetros y Memoria" },
        { id: "u2_s7", nombre: "Semana 7 — Gestión de Permisos y Roles de Base de Datos" },
        { id: "u2_s8", nombre: "Semana 8 — Evaluaciones Parciales y Consolidación de Motor" }
      ]
    },
    {
      id: "u3",
      tabTitle: "UNIDAD III",
      numero: "03",
      titulo: "UNIDAD 03",
      concepto: "SEGURIDAD CORPORATIVA, CONECTIVIDAD DE RED Y ALTA DISPONIBILIDAD",
      actividades: [
        { id: "u3_s9", nombre: "Semana 9 — Encriptación de Datos y Auditoría Corporativa" },
        { id: "u3_s10", nombre: "Semana 10 — Políticas de Backups y Respaldo Empresarial" },
        { id: "u3_s11", nombre: "Semana 11 — Restauración ante Desastres y Pruebas DRP" },
        { id: "u3_s12", nombre: "Semana 12 — Replicación, Clusters y Alta Disponibilidad (HA)" }
      ]
    },
    {
      id: "u4",
      tabTitle: "UNIDAD IV",
      numero: "04",
      titulo: "UNIDAD 04",
      concepto: "MONITOREO DE SERVIDORES, OPTIMIZACIÓN DEL DESEMPEÑO Y RECUPERACIÓN",
      actividades: [
        { id: "u4_s13", nombre: "Semana 13 — Monitoreo de Rendimiento y Recursos de Servidor" },
        { id: "u4_s14", nombre: "Semana 14 — SQL Profiler y Detección de Cuellos de Botella" },
        { id: "u4_s15", nombre: "Semana 15 — Optimización de Índices y Planes de Ejecución" },
        { id: "u4_s16", nombre: "Semana 16 — Entrega Final y Validación Integral del Portafolio" },
        { id: "u4_s17", nombre: "Semana 17 — Trabajo Final" }
      ]
    }
  ];

  const selectedUnitData = unidades.find(u => u.id === selectedUnitId);

  // Calculate total files in a unit
  const getUnitFilesCount = (unit: typeof unidades[0]) => {
    return unit.actividades.reduce((acc, act) => {
      return acc + (uploadedFiles[act.id]?.length || 0);
    }, 0);
  };

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 animate-in fade-in zoom-in-95 duration-500 relative">
      
      {/* HEADER BANNER ANIMADO */}
      <div className="text-center mb-14 relative">
        <div className="absolute inset-0 bg-cyan-500/10 blur-[100px] rounded-full animate-pulse"></div>
        <p className="text-cyan-400 font-bold tracking-[0.3em] text-xs uppercase flex items-center justify-center gap-3 mb-4 animate-in slide-in-from-top-4 fade-in duration-700 delay-150">
          <span className="text-[10px] animate-spin-slow">✦</span> 
          BASE DE DATOS II 
          <span className="text-[10px] animate-spin-slow">✦</span>
        </p>
        <h2 className="relative text-4xl md:text-6xl font-[family-name:var(--font-bodoni)] font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-cyan-100 to-white mb-2 tracking-widest drop-shadow-[0_0_25px_rgba(34,211,238,0.4)] animate-in slide-in-from-bottom-8 fade-in zoom-in-95 duration-1000 hover:scale-105 transition-transform cursor-default">
          UNIDADES DEL CURSO
        </h2>
        <div className="w-24 h-1 mx-auto bg-gradient-to-r from-transparent via-cyan-400 to-transparent rounded-full animate-in fade-in zoom-in duration-1000 delay-300"></div>
      </div>

      {/* Grid de Unidades */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
        {unidades.map((unidad, index) => {
          const totalFiles = getUnitFilesCount(unidad);
          return (
            <div 
              key={unidad.id}
              onClick={() => {
                setSelectedUnitId(unidad.id);
                loadFiles(true);
              }}
              className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-[#0f172a]/95 to-[#0B1120]/95 border border-cyan-500/20 shadow-[0_0_30px_rgba(34,211,238,0.05)] p-6 sm:p-10 backdrop-blur-md group cursor-pointer hover:border-cyan-400/50 hover:shadow-[0_0_50px_rgba(34,211,238,0.15)] transition-all duration-500 animate-in slide-in-from-bottom-4"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Glow de fondo dinámico */}
              <div className="absolute -top-24 -right-24 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px] group-hover:bg-cyan-400/20 transition-all duration-700"></div>
              
              {/* Marca de agua gigante */}
              <div className="absolute -bottom-4 -right-4 text-[8rem] font-black text-white/[0.03] select-none pointer-events-none leading-none font-sans tracking-tighter">
                {unidad.numero}
              </div>

              <div className="relative z-10 flex flex-col gap-6">
                <div className="flex items-center gap-6">
                  {/* Anillo circular animado */}
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 p-[2px] flex-shrink-0 shadow-[0_0_20px_rgba(34,211,238,0.2)] group-hover:shadow-[0_0_30px_rgba(34,211,238,0.4)] transition-shadow duration-500">
                    <div className="w-full h-full bg-[#0B1120] rounded-full flex items-center justify-center">
                      <span className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
                        U{unidad.numero}
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/40 border border-cyan-500/30 shadow-inner">
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
                        <span className="text-cyan-300 text-[10px] font-bold tracking-[0.2em] uppercase">{unidad.tabTitle}</span>
                      </div>
                      {totalFiles > 0 && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                          {totalFiles} {totalFiles === 1 ? 'archivo' : 'archivos'}
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md">
                      {unidad.titulo}
                    </h3>
                  </div>
                </div>
                
                <div className="flex-1">
                  <p className="text-slate-300 text-sm sm:text-base leading-relaxed font-light">
                    {unidad.concepto}
                  </p>
                </div>

                <div className="mt-2 flex items-center justify-between text-cyan-400 text-sm font-medium">
                  <div className="flex items-center opacity-80 group-hover:opacity-100 transition-opacity">
                    <span>Ver Semanas ({unidad.actividades.length})</span>
                    <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </div>
                  <span className="text-xs text-slate-400 group-hover:text-cyan-300 transition-colors">
                    Semanas {unidad.actividades[0].nombre.split(' — ')[0].replace('Semana ', '')} a {unidad.actividades[unidad.actividades.length - 1].nombre.split(' — ')[0].replace('Semana ', '')}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Flotante de Semanas */}
      {selectedUnitData && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#020617]/85 backdrop-blur-md animate-in fade-in duration-300"
          onClick={() => setSelectedUnitId(null)}
        >
          <div 
            className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-[#0f172a] to-[#0B1120] rounded-[2.5rem] border border-cyan-500/30 shadow-[0_0_80px_rgba(34,211,238,0.2)] p-6 sm:p-10 hide-scrollbar"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Controles de cabecera */}
            <div className="absolute top-6 right-6 flex items-center gap-2 z-10">
              <button 
                onClick={() => loadFiles(true)}
                disabled={loadingFiles}
                title="Actualizar archivos de todas las semanas"
                className="w-11 h-11 rounded-full bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-300 hover:bg-cyan-500 hover:text-white hover:border-transparent transition-all shadow-lg cursor-pointer"
              >
                <RotateCw className={`w-5 h-5 ${loadingFiles ? 'animate-spin text-cyan-400' : ''}`} />
              </button>
              <button 
                onClick={(e) => { e.stopPropagation(); setSelectedUnitId(null); }}
                className="w-11 h-11 rounded-full bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400 hover:bg-cyan-500 hover:text-white hover:border-transparent transition-all shadow-lg cursor-pointer"
                title="Cerrar modal"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="mb-8 pr-28">
              <div className="flex flex-wrap items-center gap-3 mb-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-500/40">
                  <span className="text-cyan-300 text-xs font-bold tracking-[0.2em] uppercase">{selectedUnitData.tabTitle}</span>
                </div>
                {loadingFiles && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-cyan-400 bg-cyan-950/50 px-3 py-1 rounded-full border border-cyan-500/30">
                    <RotateCw className="w-3 h-3 animate-spin" />
                    Sincronizando archivos...
                  </span>
                )}
              </div>
              <h3 className="text-2xl sm:text-4xl md:text-5xl font-black text-white tracking-tight mb-2 drop-shadow-md">
                Semanas de la {selectedUnitData.titulo}
              </h3>
              <p className="text-cyan-300/80 text-sm sm:text-base font-light max-w-3xl">
                {selectedUnitData.concepto}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {selectedUnitData.actividades.map((act, index) => {
                const filesForAct = uploadedFiles[act.id] || [];
                const parts = act.nombre.split(' — ');
                const weekLabel = parts[0];
                const weekDesc = parts[1] || "";

                const pdfFiles = filesForAct.filter(f => categorizeFile(f) === 'pdf');
                const sqlFiles = filesForAct.filter(f => categorizeFile(f) === 'sql');
                const visualFiles = filesForAct.filter(f => categorizeFile(f) === 'visual');
                const webFiles = filesForAct.filter(f => categorizeFile(f) === 'web');
                const otherFiles = filesForAct.filter(f => {
                  const cat = categorizeFile(f);
                  return cat !== 'pdf' && cat !== 'sql' && cat !== 'visual' && cat !== 'web';
                });

                const activeCategory = categoryFilter[act.id] || 'all';

                const renderFileRow = (file: any) => {
                  const badge = getFileBadge(file);
                  const isWebLink = file.isLink || file.name.includes('.link.') || file.name.endsWith('.url');
                  const targetUrl = file.linkUrl || file.url;

                  return (
                    <div key={file.path || file.name} className="flex items-center justify-between bg-white/5 hover:bg-white/10 p-2.5 sm:p-3 rounded-xl border border-white/5 transition-colors gap-2">
                      <div 
                        className="flex items-center gap-2.5 sm:gap-3 overflow-hidden pr-2 cursor-pointer flex-1 min-w-0"
                        onClick={() => {
                          if (isWebLink && file.linkUrl) {
                            window.open(file.linkUrl, '_blank', 'noopener,noreferrer');
                          } else {
                            setPreviewFile(file);
                          }
                        }}
                        title={isWebLink ? `Abrir enlace web: ${file.linkUrl || file.name}` : "Haz clic para previsualizar sin descargar"}
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${badge.bg}`}>
                          {badge.icon}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs sm:text-sm text-slate-200 hover:text-cyan-300 truncate font-medium transition-colors">
                            {file.displayName || file.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-cyan-400/80 font-bold tracking-wider">{badge.label}</span>
                            {isWebLink && file.linkUrl ? (
                              <span className="text-[10px] text-emerald-400/80 truncate max-w-[200px] hidden sm:inline">{file.linkUrl}</span>
                            ) : (
                              <span className="text-[10px] text-slate-500 hidden sm:inline">• Clic para ver</span>
                            )}
                          </div>
                        </div>
                        {uploading[`${act.id}-${file.name}`] && (
                          <span className="text-xs text-cyan-400 animate-pulse ml-2 whitespace-nowrap">Subiendo...</span>
                        )}
                      </div>
                      
                      {/* Botones de acción explícitos */}
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {isWebLink && (
                          <a 
                            href={file.linkUrl || file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 flex items-center gap-1.5 bg-emerald-500/20 hover:bg-emerald-500/40 text-emerald-300 rounded-lg transition-colors cursor-pointer border border-emerald-500/30 text-xs font-semibold"
                            title="Abrir página web en nueva pestaña"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Visitar</span>
                          </a>
                        )}

                        {/* Botón 1: VER ARCHIVO (Previsualizar en panel sin descargar) */}
                        <button 
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setPreviewFile(file);
                          }}
                          className="px-2.5 py-1.5 flex items-center gap-1.5 bg-blue-500/20 hover:bg-blue-500/40 text-blue-300 rounded-lg transition-colors cursor-pointer border border-blue-500/30 text-xs font-semibold"
                          title="Ver en el panel interactivo"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Ver</span>
                        </button>

                        {/* Botón 2: DESCARGAR MANUALMENTE (solo archivos) */}
                        {!isWebLink && (
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleDownloadFile(file);
                            }}
                            className="px-2.5 py-1.5 flex items-center gap-1.5 bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 rounded-lg transition-colors cursor-pointer border border-cyan-500/30 text-xs font-semibold"
                            title="Descargar este archivo a tu equipo"
                            disabled={downloadingFile === file.name}
                          >
                            {downloadingFile === file.name ? (
                              <>
                                <div className="w-3.5 h-3.5 border-2 border-cyan-300 border-t-transparent rounded-full animate-spin" />
                                <span className="hidden sm:inline">...</span>
                              </>
                            ) : (
                              <>
                                <Download className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Descargar</span>
                              </>
                            )}
                          </button>
                        )}

                        {isAdmin && (
                          <button 
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleRemoveFile(act.id, file);
                            }}
                            disabled={Boolean(deletingPaths[file.path || file.name])}
                            className="w-8 h-8 flex items-center justify-center bg-red-500/10 hover:bg-red-500/30 text-red-400 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            title="Eliminar"
                          >
                            {deletingPaths[file.path || file.name] ? (
                              <div className="w-3.5 h-3.5 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <X className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                };

                return (
                  <div
                    key={act.id}
                    className={`group relative bg-[#0f172a]/80 backdrop-blur-xl rounded-[2rem] border border-cyan-900/50 hover:border-cyan-400/60 transition-all duration-500 overflow-hidden shadow-xl hover:shadow-[0_10px_40px_rgba(34,211,238,0.2)] flex flex-col ${
                      selectedUnitData.actividades.length % 2 === 1 && index === selectedUnitData.actividades.length - 1 ? 'lg:col-span-2' : ''
                    }`}
                  >
                    {/* Línea de brillo superior */}
                    <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyan-500/0 to-transparent group-hover:via-cyan-400/80 transition-all duration-700"></div>
                    
                    <div className="p-5 sm:p-7 flex-1 flex flex-col">
                      <div className="flex items-start justify-between mb-4 gap-3">
                        <div className="flex items-start gap-3 sm:gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-[#0B1120] border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-black text-base sm:text-lg group-hover:scale-105 group-hover:bg-gradient-to-br group-hover:from-blue-500 group-hover:to-cyan-400 group-hover:text-white group-hover:border-transparent transition-all duration-500 flex-shrink-0 shadow-inner">
                            S{act.id.split('_s')[1] || index + 1}
                          </div>
                          <div className="pt-0.5 min-w-0">
                            <div className="flex items-center gap-2">
                              <h4 className="text-white font-bold text-base sm:text-lg tracking-wide group-hover:text-cyan-300 transition-colors">
                                {weekLabel}
                              </h4>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-cyan-300">
                                {filesForAct.length} {filesForAct.length === 1 ? 'archivo' : 'archivos'}
                              </span>
                            </div>
                            <p className="text-slate-400 text-xs sm:text-sm leading-snug line-clamp-2 mt-0.5">
                              {weekDesc}
                            </p>
                          </div>
                        </div>
                        
                        {isAdmin && (
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {/* Botón rápido Agregar Link / Index Web */}
                            <button
                              type="button"
                              onClick={() => handleOpenAddLinkModal(act.id, act.nombre)}
                              className="inline-flex items-center justify-center w-9 h-9 bg-emerald-950/60 hover:bg-emerald-500 hover:text-white text-emerald-400 rounded-xl transition-all border border-emerald-500/40 hover:border-transparent cursor-pointer shadow-sm group/linkbtn"
                              title="Agregar Link o Index Web a esta semana"
                            >
                              <Globe className="w-4 h-4 group-hover/linkbtn:scale-110 transition-transform" />
                            </button>

                            {/* Botón rápido Subir Archivo */}
                            <label className="cursor-pointer inline-flex items-center justify-center w-9 h-9 bg-cyan-950/60 hover:bg-cyan-500 hover:text-white text-cyan-400 rounded-xl transition-all border border-cyan-500/40 hover:border-transparent group/btn shadow-sm" title="Subir cualquier archivo a esta semana">
                              <Upload className="w-4 h-4 group-hover/btn:-translate-y-0.5 transition-transform" />
                              <input 
                                type="file" 
                                className="hidden" 
                                multiple
                                onChange={(e) => handleFileUpload(act.id, e)}
                                accept=".html,.htm,.sql,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.json,.js,.ts,.css,.py,.java,.cs,.cpp,.c,.php,.xml,.md,.zip,.rar,.7z,.png,.jpg,.jpeg,.webp,.svg,.bmp"
                              />
                            </label>
                          </div>
                        )}
                      </div>

                      {/* APARTADOS DE ORDEN (Conforme a referencia imagen + Espacio para Links / Index Web) */}
                      <div className="flex flex-col gap-2 mb-4">
                        <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                          {/* Apartado 1: Ver documento PDF (marcado en rojo) */}
                          <button
                            type="button"
                            onClick={() => {
                              if (activeCategory === 'pdf') {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'all' }));
                              } else {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'pdf' }));
                                if (pdfFiles.length === 1) {
                                  setPreviewFile(pdfFiles[0]);
                                }
                              }
                            }}
                            className={`group/btn relative px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all duration-300 cursor-pointer ${
                              activeCategory === 'pdf'
                                ? 'bg-rose-950/50 border-rose-400 text-white shadow-[0_0_20px_rgba(244,63,94,0.3)] ring-1 ring-rose-400/50'
                                : 'bg-[#0B1120]/90 hover:bg-rose-950/20 border-white/10 hover:border-rose-500/40 text-slate-300 hover:text-white'
                            }`}
                            title="Ver documento PDF"
                          >
                            <div className="flex items-center gap-2 truncate pr-1">
                              <FileText className={`w-4 h-4 flex-shrink-0 ${activeCategory === 'pdf' ? 'text-rose-400' : 'text-rose-400/80 group-hover/btn:text-rose-300'}`} />
                              <span className="truncate">Ver documento PDF</span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                              pdfFiles.length > 0 
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' 
                                : 'bg-white/5 text-slate-500 border border-white/5'
                            }`}>
                              {pdfFiles.length}
                            </span>
                          </button>

                          {/* Apartado 2: Script SQL (marcado en azul) */}
                          <button
                            type="button"
                            onClick={() => {
                              if (activeCategory === 'sql') {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'all' }));
                              } else {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'sql' }));
                                if (sqlFiles.length === 1) {
                                  setPreviewFile(sqlFiles[0]);
                                }
                              }
                            }}
                            className={`group/btn relative px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all duration-300 cursor-pointer ${
                              activeCategory === 'sql'
                                ? 'bg-cyan-950/50 border-cyan-400 text-white shadow-[0_0_20px_rgba(34,211,238,0.3)] ring-1 ring-cyan-400/50'
                                : 'bg-[#0B1120]/90 hover:bg-cyan-950/20 border-white/10 hover:border-cyan-500/40 text-slate-300 hover:text-white'
                            }`}
                            title="Script SQL"
                          >
                            <div className="flex items-center gap-2 truncate pr-1">
                              <Database className={`w-4 h-4 flex-shrink-0 ${activeCategory === 'sql' ? 'text-cyan-400' : 'text-cyan-400/80 group-hover/btn:text-cyan-300'}`} />
                              <span className="truncate">Script SQL</span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                              sqlFiles.length > 0 
                                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' 
                                : 'bg-white/5 text-slate-500 border border-white/5'
                            }`}>
                              {sqlFiles.length}
                            </span>
                          </button>

                          {/* Apartado 3: Documentación visual (marcado en amarillo) */}
                          <button
                            type="button"
                            onClick={() => {
                              if (activeCategory === 'visual') {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'all' }));
                              } else {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'visual' }));
                                if (visualFiles.length === 1) {
                                  setPreviewFile(visualFiles[0]);
                                }
                              }
                            }}
                            className={`group/btn relative px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all duration-300 cursor-pointer ${
                              activeCategory === 'visual'
                                ? 'bg-amber-950/50 border-amber-400 text-white shadow-[0_0_20px_rgba(251,191,36,0.3)] ring-1 ring-amber-400/50'
                                : 'bg-[#0B1120]/90 hover:bg-amber-950/20 border-white/10 hover:border-amber-500/40 text-slate-300 hover:text-white'
                            }`}
                            title="Documentación visual"
                          >
                            <div className="flex items-center gap-2 truncate pr-1">
                              <ImageIcon className={`w-4 h-4 flex-shrink-0 ${activeCategory === 'visual' ? 'text-amber-400' : 'text-amber-400/80 group-hover/btn:text-amber-300'}`} />
                              <span className="truncate">Documentación visual</span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                              visualFiles.length > 0 
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' 
                                : 'bg-white/5 text-slate-500 border border-white/5'
                            }`}>
                              {visualFiles.length}
                            </span>
                          </button>

                          {/* Apartado 4: Links / Index Web (marcado en verde esmeralda) */}
                          <button
                            type="button"
                            onClick={() => {
                              if (activeCategory === 'web') {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'all' }));
                              } else {
                                setCategoryFilter(prev => ({ ...prev, [act.id]: 'web' }));
                                if (webFiles.length === 1) {
                                  if (webFiles[0].isLink && webFiles[0].linkUrl) {
                                    window.open(webFiles[0].linkUrl, '_blank', 'noopener,noreferrer');
                                  } else {
                                    setPreviewFile(webFiles[0]);
                                  }
                                }
                              }
                            }}
                            className={`group/btn relative px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition-all duration-300 cursor-pointer ${
                              activeCategory === 'web'
                                ? 'bg-emerald-950/50 border-emerald-400 text-white shadow-[0_0_20px_rgba(16,185,129,0.3)] ring-1 ring-emerald-400/50'
                                : 'bg-[#0B1120]/90 hover:bg-emerald-950/20 border-white/10 hover:border-emerald-500/40 text-slate-300 hover:text-white'
                            }`}
                            title="Links e Index de Páginas Web"
                          >
                            <div className="flex items-center gap-2 truncate pr-1">
                              <Globe className={`w-4 h-4 flex-shrink-0 ${activeCategory === 'web' ? 'text-emerald-400' : 'text-emerald-400/80 group-hover/btn:text-emerald-300'}`} />
                              <span className="truncate">Links / Index Web</span>
                            </div>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                              webFiles.length > 0 
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' 
                                : 'bg-white/5 text-slate-500 border border-white/5'
                            }`}>
                              {webFiles.length}
                            </span>
                          </button>
                        </div>

                        {/* Filtro activo: barra rápida para volver a todos */}
                        {activeCategory !== 'all' && (
                          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-cyan-950/40 border border-cyan-500/30 text-[11px] animate-in fade-in duration-200">
                            <span className="text-cyan-300 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
                              Mostrando: <strong className="text-white">
                                {activeCategory === 'pdf' ? 'Documentos PDF' : activeCategory === 'sql' ? 'Scripts SQL' : activeCategory === 'visual' ? 'Documentación Visual' : 'Links / Index Web'}
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => setCategoryFilter(prev => ({ ...prev, [act.id]: 'all' }))}
                              className="text-cyan-400 hover:text-white font-semibold underline underline-offset-2 cursor-pointer transition-colors"
                            >
                              Ver todos los apartados
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Área de Archivos Ordenados (solo si hay archivos o en modo administrador) */}
                      {(filesForAct.length > 0 || isAdmin) && (
                        <div className="mt-auto bg-[#0B1120]/80 rounded-2xl p-3.5 sm:p-4 border border-white/5 shadow-inner min-h-[90px] flex flex-col justify-center">
                        {Object.entries(uploading).some(([k, v]) => v && k.startsWith(`${act.id}-`)) && (
                          <div className="mb-3 px-3 py-2 rounded-xl bg-cyan-950/60 border border-cyan-400/40 flex items-center gap-2.5 text-xs text-cyan-200 animate-pulse">
                            <div className="w-4 h-4 border-2 border-cyan-300 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                            <span className="truncate font-medium">
                              Subiendo: {Object.entries(uploading)
                                .filter(([k, v]) => v && k.startsWith(`${act.id}-`))
                                .map(([k]) => k.slice(`${act.id}-`.length))
                                .join(', ')}
                            </span>
                          </div>
                        )}
                        {filesForAct.length > 0 ? (
                          <div className="flex flex-col gap-3">
                            {/* 1. SECCIÓN DOCUMENTOS PDF */}
                            {(activeCategory === 'all' || activeCategory === 'pdf') && (
                              <div className="flex flex-col gap-2">
                                {(activeCategory === 'all' ? pdfFiles.length > 0 : true) && (
                                  <div className="flex items-center justify-between text-xs font-bold text-rose-300 pb-1 px-1 border-b border-rose-500/20">
                                    <div className="flex items-center gap-2">
                                      <FileText className="w-3.5 h-3.5 text-rose-400" />
                                      <span>Documentos PDF ({pdfFiles.length})</span>
                                    </div>
                                    {isAdmin && (
                                      <label className="cursor-pointer text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-1 font-semibold" title="Subir otro documento PDF">
                                        <Upload className="w-3 h-3" />
                                        <span>+ Subir PDF</span>
                                        <input type="file" className="hidden" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" onChange={(e) => handleFileUpload(act.id, e)} />
                                      </label>
                                    )}
                                  </div>
                                )}
                                
                                {pdfFiles.length > 0 ? (
                                  pdfFiles.map((file) => renderFileRow(file))
                                ) : activeCategory === 'pdf' ? (
                                  <div className="text-center py-4 bg-white/[0.02] rounded-xl border border-dashed border-rose-500/20">
                                    <p className="text-xs text-slate-400">Sin documentos PDF subidos en esta semana</p>
                                    {isAdmin && (
                                      <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 rounded-lg text-xs font-semibold cursor-pointer border border-rose-500/30">
                                        <Upload className="w-3 h-3" />
                                        <span>Subir documento PDF</span>
                                        <input type="file" className="hidden" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" onChange={(e) => handleFileUpload(act.id, e)} />
                                      </label>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            )}

                            {/* 2. SECCIÓN SCRIPTS SQL */}
                            {(activeCategory === 'all' || activeCategory === 'sql') && (
                              <div className={`flex flex-col gap-2 ${activeCategory === 'all' && pdfFiles.length > 0 && sqlFiles.length > 0 ? 'pt-2 border-t border-white/5' : ''}`}>
                                {(activeCategory === 'all' ? sqlFiles.length > 0 : true) && (
                                  <div className="flex items-center justify-between text-xs font-bold text-cyan-300 pb-1 px-1 border-b border-cyan-500/20">
                                    <div className="flex items-center gap-2">
                                      <Database className="w-3.5 h-3.5 text-cyan-400" />
                                      <span>Scripts SQL ({sqlFiles.length})</span>
                                    </div>
                                    {isAdmin && (
                                      <label className="cursor-pointer text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold" title="Subir otro script SQL">
                                        <Upload className="w-3 h-3" />
                                        <span>+ Subir SQL</span>
                                        <input type="file" className="hidden" multiple accept=".sql,.txt,.py,.js,.ts,.html,.css,.json" onChange={(e) => handleFileUpload(act.id, e)} />
                                      </label>
                                    )}
                                  </div>
                                )}

                                {sqlFiles.length > 0 ? (
                                  sqlFiles.map((file) => renderFileRow(file))
                                ) : activeCategory === 'sql' ? (
                                  <div className="text-center py-4 bg-white/[0.02] rounded-xl border border-dashed border-cyan-500/20">
                                    <p className="text-xs text-slate-400">Sin scripts SQL subidos en esta semana</p>
                                    {isAdmin && (
                                      <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg text-xs font-semibold cursor-pointer border border-cyan-500/30">
                                        <Upload className="w-3 h-3" />
                                        <span>Subir script SQL</span>
                                        <input type="file" className="hidden" multiple accept=".sql,.txt,.py,.js,.ts,.html,.css,.json" onChange={(e) => handleFileUpload(act.id, e)} />
                                      </label>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            )}

                            {/* 3. SECCIÓN DOCUMENTACIÓN VISUAL */}
                            {(activeCategory === 'all' || activeCategory === 'visual') && (
                              <div className={`flex flex-col gap-2 ${activeCategory === 'all' && (pdfFiles.length > 0 || sqlFiles.length > 0) && visualFiles.length > 0 ? 'pt-2 border-t border-white/5' : ''}`}>
                                {(activeCategory === 'all' ? visualFiles.length > 0 : true) && (
                                  <div className="flex items-center justify-between text-xs font-bold text-amber-300 pb-1 px-1 border-b border-amber-500/20">
                                    <div className="flex items-center gap-2">
                                      <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                                      <span>Documentación Visual ({visualFiles.length})</span>
                                    </div>
                                    {isAdmin && (
                                      <label className="cursor-pointer text-[10px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold" title="Subir fotos o capturas">
                                        <Upload className="w-3 h-3" />
                                        <span>+ Subir Foto</span>
                                        <input type="file" className="hidden" multiple accept="image/*" onChange={(e) => handleFileUpload(act.id, e)} />
                                      </label>
                                    )}
                                  </div>
                                )}

                                {visualFiles.length > 0 ? (
                                  visualFiles.map((file) => renderFileRow(file))
                                ) : activeCategory === 'visual' ? (
                                  <div className="text-center py-4 bg-white/[0.02] rounded-xl border border-dashed border-amber-500/20">
                                    <p className="text-xs text-slate-400">Sin fotos o capturas subidas en esta semana</p>
                                    {isAdmin && (
                                      <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-lg text-xs font-semibold cursor-pointer border border-amber-500/30">
                                        <Upload className="w-3 h-3" />
                                        <span>Subir Foto / Captura</span>
                                        <input type="file" className="hidden" multiple accept="image/*" onChange={(e) => handleFileUpload(act.id, e)} />
                                      </label>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            )}

                            {/* 4. SECCIÓN LINKS / INDEX DE PÁGINAS */}
                            {(activeCategory === 'all' || activeCategory === 'web') && (
                              <div className={`flex flex-col gap-2 ${activeCategory === 'all' && (pdfFiles.length > 0 || sqlFiles.length > 0 || visualFiles.length > 0) && webFiles.length > 0 ? 'pt-2 border-t border-white/5' : ''}`}>
                                {(activeCategory === 'all' ? webFiles.length > 0 : true) && (
                                  <div className="flex items-center justify-between text-xs font-bold text-emerald-300 pb-1 px-1 border-b border-emerald-500/20">
                                    <div className="flex items-center gap-2">
                                      <Globe className="w-3.5 h-3.5 text-emerald-400" />
                                      <span>Links / Index de Páginas ({webFiles.length})</span>
                                    </div>
                                    {isAdmin && (
                                      <div className="flex items-center gap-2">
                                        <label className="cursor-pointer text-[10px] text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-semibold" title="Subir archivo .html o index">
                                          <Upload className="w-3 h-3" />
                                          <span>+ Subir Index/HTML</span>
                                          <input type="file" className="hidden" multiple accept=".html,.htm" onChange={(e) => handleFileUpload(act.id, e)} />
                                        </label>
                                        <span className="text-white/20">|</span>
                                        <button 
                                          type="button" 
                                          onClick={() => handleOpenAddLinkModal(act.id, act.nombre)}
                                          className="text-[10px] text-cyan-300 hover:text-cyan-200 flex items-center gap-1 font-semibold cursor-pointer"
                                          title="Agregar enlace web con URL"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          <span>+ Agregar Link</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {webFiles.length > 0 ? (
                                  webFiles.map((file) => renderFileRow(file))
                                ) : activeCategory === 'web' ? (
                                  <div className="text-center py-4 bg-white/[0.02] rounded-xl border border-dashed border-emerald-500/20 flex flex-col items-center">
                                    <p className="text-xs text-slate-400">Sin páginas HTML o enlaces web agregados en esta semana</p>
                                    {isAdmin && (
                                      <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                                        <label className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-lg text-xs font-semibold cursor-pointer border border-emerald-500/30">
                                          <Upload className="w-3 h-3" />
                                          <span>Subir archivo HTML / Index</span>
                                          <input type="file" className="hidden" multiple accept=".html,.htm" onChange={(e) => handleFileUpload(act.id, e)} />
                                        </label>
                                        <button 
                                          type="button" 
                                          onClick={() => handleOpenAddLinkModal(act.id, act.nombre)}
                                          className="inline-flex items-center gap-1.5 px-3 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg text-xs font-semibold cursor-pointer border border-cyan-500/30"
                                        >
                                          <ExternalLink className="w-3 h-3" />
                                          <span>Agregar Link / URL</span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                ) : null}
                              </div>
                            )}

                            {/* 5. SECCIÓN OTROS ARCHIVOS (si existen) */}
                            {activeCategory === 'all' && otherFiles.length > 0 && (
                              <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
                                <div className="flex items-center justify-between text-xs font-bold text-slate-300 pb-1 px-1 border-b border-white/10">
                                  <span>Otros Archivos ({otherFiles.length})</span>
                                </div>
                                {otherFiles.map((file) => renderFileRow(file))}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center text-center py-4 opacity-85">
                            <FileText className="w-7 h-7 text-slate-500 mb-1.5" />
                            <span className="text-xs font-medium text-slate-400">Sin archivos adjuntos en esta semana</span>
                            <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
                              <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 text-[11px] font-semibold transition-all">
                                <Upload className="w-3 h-3" />
                                <span>+ Subir PDF</span>
                                <input type="file" className="hidden" multiple accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt" onChange={(e) => handleFileUpload(act.id, e)} />
                              </label>
                              <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold transition-all">
                                <Upload className="w-3 h-3" />
                                <span>+ Subir SQL</span>
                                <input type="file" className="hidden" multiple accept=".sql,.txt,.py,.js,.ts,.css,.json" onChange={(e) => handleFileUpload(act.id, e)} />
                              </label>
                              <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 text-[11px] font-semibold transition-all">
                                <Upload className="w-3 h-3" />
                                <span>+ Subir Foto</span>
                                <input type="file" className="hidden" multiple accept="image/*" onChange={(e) => handleFileUpload(act.id, e)} />
                              </label>
                              <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold transition-all">
                                <Upload className="w-3 h-3" />
                                <span>+ Subir Index/HTML</span>
                                <input type="file" className="hidden" multiple accept=".html,.htm" onChange={(e) => handleFileUpload(act.id, e)} />
                              </label>
                              <button
                                type="button"
                                onClick={() => handleOpenAddLinkModal(act.id, act.nombre)}
                                className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold transition-all shadow-sm"
                              >
                                <Globe className="w-3 h-3" />
                                <span>+ Agregar Link Web</span>
                              </button>
                            </div>
                          </div>
                        )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Modal de previsualización de archivo (NO DESCARGA AUTOMÁTICAMENTE) */}
      {previewFile && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6">
          <div 
            className="absolute inset-0 bg-slate-950/85 backdrop-blur-md"
            onClick={() => setPreviewFile(null)}
          ></div>
          
          <div className="relative w-full max-w-6xl h-[88vh] bg-[#0B1120] rounded-[2rem] shadow-2xl flex flex-col border border-cyan-500/30 animate-in fade-in zoom-in-95 duration-300 overflow-hidden">
            {/* Header del Modal */}
            <div className="flex items-center justify-between p-3.5 sm:p-4 border-b border-white/10 bg-[#0f172a]">
              <div className="flex items-center gap-3 overflow-hidden pr-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${getFileBadge(previewFile.name).bg}`}>
                  {getFileBadge(previewFile.name).icon}
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-white text-sm sm:text-base font-semibold truncate" title={previewFile.name}>
                    {previewFile.name}
                  </h3>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider bg-cyan-950 text-cyan-300 border border-cyan-500/40 flex-shrink-0">
                    {getFileBadge(previewFile.name).label}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {/* HTML Toggle View */}
                {(previewFile.name.endsWith('.html') || previewFile.name.endsWith('.htm')) && (
                  <div className="flex items-center bg-[#070d17] rounded-lg p-0.5 border border-cyan-500/30 mr-1 sm:mr-2">
                    <button
                      onClick={() => setHtmlViewMode('render')}
                      className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded text-xs font-semibold transition-all ${
                        htmlViewMode === 'render' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Vista</span> Web
                    </button>
                    <button
                      onClick={() => setHtmlViewMode('code')}
                      className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded text-xs font-semibold transition-all ${
                        htmlViewMode === 'code' ? 'bg-cyan-500 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Code className="w-3.5 h-3.5" />
                      Código
                    </button>
                  </div>
                )}

                {/* Controles de Zoom para Imágenes */}
                {['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(previewFile.name.split('.').pop()?.toLowerCase() || '') && (
                  <div className="flex items-center bg-[#070d17] rounded-lg p-0.5 border border-cyan-500/30 mr-1 sm:mr-2">
                    <button
                      onClick={() => setImageZoom(z => Math.max(0.5, z - 0.25))}
                      className="p-1 text-slate-400 hover:text-white transition-colors"
                      title="Alejar"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[10px] text-cyan-300 font-mono px-1.5">
                      {Math.round(imageZoom * 100)}%
                    </span>
                    <button
                      onClick={() => setImageZoom(z => Math.min(3, z + 0.25))}
                      className="p-1 text-slate-400 hover:text-white transition-colors"
                      title="Acercar"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setImageZoom(1)}
                      className="px-1 text-[10px] text-slate-400 hover:text-white transition-colors"
                      title="Restablecer tamaño"
                    >
                      100%
                    </button>
                  </div>
                )}

                {/* Copiar código para SQL/texto */}
                {codeContent !== null && (
                  <button
                    onClick={handleCopyCode}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg transition-colors text-xs font-medium border border-cyan-500/30"
                    title="Copiar código al portapapeles"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-green-400" />
                        <span className="text-green-400 hidden sm:inline">¡Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Copiar</span>
                      </>
                    )}
                  </button>
                )}

                {/* Abrir en pestaña nueva (con vista inline) */}
                <a 
                  href={previewFile.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-500/20 hover:bg-blue-500/40 text-blue-300 rounded-lg transition-colors text-xs sm:text-sm font-medium border border-blue-500/30"
                  title="Abrir en pestaña nueva a pantalla completa"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span className="hidden sm:inline">Pantalla completa</span>
                </a>

                {/* Botón explícito de descarga manual */}
                <button 
                  onClick={() => handleDownloadFile(previewFile)}
                  disabled={downloadingFile === previewFile.name}
                  className="flex items-center gap-2 px-3 sm:px-4 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/40 text-cyan-300 rounded-lg transition-colors text-xs sm:text-sm font-medium border border-cyan-500/30 cursor-pointer"
                  title="Descargar este archivo manualmente a tu computadora"
                >
                  {downloadingFile === previewFile.name ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-cyan-300 border-t-transparent rounded-full animate-spin" />
                      <span className="hidden sm:inline">Descargando...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span className="hidden sm:inline">Descargar</span>
                    </>
                  )}
                </button>

                {/* Cerrar modal */}
                <button 
                  onClick={() => setPreviewFile(null)}
                  className="w-9 h-9 flex items-center justify-center bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg transition-colors"
                  title="Cerrar visor"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Contenedor principal de visualización */}
            <div className="flex-1 w-full relative bg-[#070d17] overflow-hidden flex items-center justify-center">
              {(() => {
                const ext = previewFile.name.split('.').pop()?.toLowerCase() || '';
                const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'];
                const codeExts = ['sql', 'html', 'htm', 'txt', 'json', 'js', 'ts', 'css', 'py', 'java', 'cs', 'cpp', 'c', 'php', 'xml', 'md', 'csv'];
                const docExts = ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'rtf'];

                // 1. VISUALIZADOR DE IMÁGENES
                if (imageExts.includes(ext)) {
                  return (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 overflow-auto relative select-none">
                      {imageLoading && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070d17]/80 gap-3 z-10">
                          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
                          <p className="text-xs text-cyan-300">Cargando imagen...</p>
                        </div>
                      )}
                      <div 
                        className="transition-transform duration-200 ease-out flex items-center justify-center max-w-full max-h-full"
                        style={{ transform: `scale(${imageZoom})` }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img 
                          src={previewFile.url} 
                          alt={previewFile.name} 
                          onLoad={() => setImageLoading(false)}
                          onError={() => setImageLoading(false)}
                          className="max-w-[85vw] max-h-[72vh] object-contain rounded-xl shadow-[0_0_50px_rgba(0,0,0,0.8)] border border-cyan-500/20"
                        />
                      </div>
                    </div>
                  );
                }

                // 2. VISUALIZADOR HTML (Render interactivo o código)
                if (ext === 'html' || ext === 'htm') {
                  if (htmlViewMode === 'render') {
                    return (
                      <iframe 
                        srcDoc={codeContent || undefined}
                        src={!codeContent ? previewFile.url : undefined}
                        className="w-full h-full border-0 bg-white" 
                        title={previewFile.name}
                        sandbox="allow-scripts allow-same-origin"
                      />
                    );
                  }
                  // Si es modo código, continúa hacia abajo al bloque de código
                }

                // 3. VISUALIZADOR DE CÓDIGO (SQL, JSON, TEXTO, ETC.)
                if (codeExts.includes(ext)) {
                  const lineCount = (codeContent || "").split('\n').length;
                  return (
                    <div className="w-full h-full bg-[#070d17] p-4 sm:p-6 overflow-auto select-text font-mono text-xs sm:text-sm text-cyan-200 leading-relaxed flex flex-col">
                      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/5 text-slate-400 text-xs">
                        <span className="font-semibold text-cyan-400">{previewFile.name}</span>
                        <span>{lineCount} líneas</span>
                      </div>
                      {loadingCode ? (
                        <div className="flex flex-col items-center justify-center flex-1 text-slate-400 gap-3">
                          <div className="w-8 h-8 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
                          <p className="text-xs">Cargando contenido del archivo...</p>
                        </div>
                      ) : (
                        <pre className="whitespace-pre font-mono selection:bg-cyan-500/30 selection:text-white overflow-x-auto flex-1">
                          <code>{codeContent || "Archivo sin contenido disponible."}</code>
                        </pre>
                      )}
                    </div>
                  );
                }

                // 4. VISUALIZADOR DE PDF
                if (ext === 'pdf') {
                  return (
                    <div className="w-full h-full relative bg-slate-950 flex flex-col">
                      <iframe 
                        src={`${previewFile.url}#toolbar=1&navpanes=0`} 
                        className="w-full h-full border-0 bg-slate-950" 
                        title={previewFile.name}
                      />
                    </div>
                  );
                }

                // 5. DOCUMENTOS DE OFFICE (.DOCX, .XLSX, .PPTX)
                if (docExts.includes(ext)) {
                  return (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-[#070d17] p-8 text-center max-w-xl mx-auto">
                      <div className="w-20 h-20 rounded-3xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mb-6 shadow-xl">
                        <FileText className="w-10 h-10 text-blue-400" />
                      </div>
                      <h4 className="text-xl sm:text-2xl font-bold text-white mb-3">{previewFile.name}</h4>
                      <p className="text-sm text-slate-300 leading-relaxed mb-3">
                        Los documentos ofimáticos (.docx, .xlsx, .pptx) se procesan como aplicaciones de escritorio.
                      </p>
                      <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs text-cyan-300 mb-8 max-w-md">
                        ℹ️ <b>Sin descargas automáticas:</b> Para visualizar o editar este documento en tu equipo, haz clic en el botón de descarga a continuación.
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-4">
                        <button
                          onClick={() => handleDownloadFile(previewFile)}
                          className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold rounded-2xl text-sm flex items-center gap-2 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer hover:-translate-y-0.5"
                        >
                          <Download className="w-4 h-4" />
                          Descargar archivo manualmente
                        </button>
                      </div>
                    </div>
                  );
                }

                // 6. FORMATOS NO PREVISUALIZABLES
                return (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[#070d17] p-8 text-center max-w-md mx-auto">
                    <FileText className="w-16 h-16 text-slate-500 mb-4" />
                    <h4 className="text-lg font-bold text-white mb-2">Formato .{ext.toUpperCase()}</h4>
                    <p className="text-slate-400 text-sm mb-6">
                      Este formato de archivo no dispone de visualizador web embebido. Puedes descargarlo manualmente a tu equipo cuando desees.
                    </p>
                    <button
                      onClick={() => handleDownloadFile(previewFile)}
                      className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-xl text-sm flex items-center gap-2 shadow-lg transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Descargar archivo
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Modal para Agregar Enlace / Link Web */}
      {linkModalState && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-[#0B1120] border border-cyan-500/40 rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(6,182,212,0.25)] flex flex-col gap-5">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-white text-lg font-bold">Agregar Enlace / Página Web</h3>
                  <p className="text-xs text-cyan-300/80 truncate max-w-[280px]">
                    {linkModalState.actividadNombre}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setLinkModalState(null)}
                className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveLink} className="flex flex-col gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Título o Nombre de la Página
                </label>
                <input 
                  type="text" 
                  required
                  value={linkModalState.title}
                  onChange={(e) => setLinkModalState(prev => prev ? { ...prev, title: e.target.value } : null)}
                  placeholder="Ej: Manual SQL Server - Index Interactivo"
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070d17] border border-cyan-500/30 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  URL o Enlace Web (https://...)
                </label>
                <input 
                  type="text" 
                  required
                  value={linkModalState.url}
                  onChange={(e) => setLinkModalState(prev => prev ? { ...prev, url: e.target.value } : null)}
                  placeholder="https://ejemplo.com o http://localhost:3000/..."
                  className="w-full px-4 py-2.5 rounded-xl bg-[#070d17] border border-cyan-500/30 text-white placeholder-slate-500 text-sm focus:outline-none focus:border-cyan-400 font-mono transition-colors"
                />
              </div>

              <div className="flex items-center gap-2 text-[11px] text-slate-400 bg-white/5 p-3 rounded-xl border border-white/5">
                <Sparkles className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                <span>Este enlace se guardará en tu portafolio y podrás visitarlo directamente o abrirlo en el visor interactivo.</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setLinkModalState(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingLink}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 transition-all shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {savingLink ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Guardar Enlace</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
