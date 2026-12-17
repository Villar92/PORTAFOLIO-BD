"use client";

import React, { useEffect, useState } from "react";
import { 
  Database, Sparkles, Terminal, ShieldCheck, Layers, Cpu, 
  Zap, Activity, ArrowRight, Server, Code2, Binary 
} from "lucide-react";

export function Presentacion({ setActiveTab }: { setActiveTab: (tab: string) => void, activeTab?: string }) {
  const [mounted, setMounted] = useState(false);
  const [activeStat, setActiveStat] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const stats = [
    {
      id: "clausulas",
      value: "100+",
      label: "Cláusulas SQL",
      desc: "DDL, DML, Triggers y Funciones",
      icon: Terminal,
      neonColor: "from-cyan-500 to-blue-500",
      glowColor: "rgba(6, 182, 212, 0.4)",
      borderColor: "border-cyan-400/40 hover:border-cyan-300",
      textColor: "text-cyan-300"
    },
    {
      id: "unidades",
      value: "04",
      label: "Unidades",
      desc: "De modelado a alta disponibilidad",
      icon: Layers,
      neonColor: "from-blue-500 to-indigo-500",
      glowColor: "rgba(59, 130, 246, 0.4)",
      borderColor: "border-blue-400/40 hover:border-blue-300",
      textColor: "text-blue-300"
    },
    {
      id: "laboratorios",
      value: "17",
      label: "Semanas Lab",
      desc: "Evidencias y scripts auditados",
      icon: Cpu,
      neonColor: "from-purple-500 to-pink-500",
      glowColor: "rgba(168, 85, 247, 0.4)",
      borderColor: "border-purple-400/40 hover:border-purple-300",
      textColor: "text-purple-300"
    },
    {
      id: "seguridad",
      value: "99.9%",
      label: "Disponibilidad",
      desc: "Backups, Cifrado TDE y Logs",
      icon: ShieldCheck,
      neonColor: "from-emerald-400 to-cyan-500",
      glowColor: "rgba(16, 185, 129, 0.4)",
      borderColor: "border-emerald-400/40 hover:border-emerald-300",
      textColor: "text-emerald-300"
    }
  ];

  const techBadges = [
    { label: "SQL Server 2022", color: "text-cyan-300 border-cyan-500/30 bg-cyan-950/40" },
    { label: "T-SQL Avanzado", color: "text-blue-300 border-blue-500/30 bg-blue-950/40" },
    { label: "Transacciones ACID", color: "text-purple-300 border-purple-500/30 bg-purple-950/40" },
    { label: "Cifrado TDE & Logs", color: "text-emerald-300 border-emerald-500/30 bg-emerald-950/40" },
    { label: "Alta Disponibilidad", color: "text-amber-300 border-amber-500/30 bg-amber-950/40" },
    { label: "Backups & Recovery", color: "text-rose-300 border-rose-500/30 bg-rose-950/40" },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[85vh] py-6 sm:py-12 px-3 sm:px-6 relative overflow-hidden">

      {/* Cyber Grid y Líneas de Escaneo Holográficas de Fondo */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {/* Glows de Neón Estilo Gamer */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] sm:w-[900px] h-[350px] bg-gradient-to-r from-cyan-500/20 via-blue-600/20 to-purple-600/20 blur-[130px] rounded-full pointer-events-none"></div>
        <div className="absolute top-10 left-10 w-72 h-72 bg-cyan-500/15 blur-[90px] rounded-full pointer-events-none"></div>
        <div className="absolute bottom-10 right-10 w-80 h-80 bg-purple-500/15 blur-[100px] rounded-full pointer-events-none"></div>
      </div>

      {/* Contenedor Principal con Animación de Entrada */}
      <div className={`max-w-6xl w-full flex flex-col items-center text-center relative z-10 transition-all duration-1000 ${mounted ? 'opacity-100 translate-y-0 filter-none' : 'opacity-0 translate-y-10 blur-sm'}`}>

        {/* 1. HUD SUPERIOR: Status de Sistema Gamer / Consola High-Tech */}
        <div className="w-full flex flex-wrap items-center justify-between gap-3 mb-8 max-w-4xl px-2">
          {/* Status del Núcleo */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#070d19]/90 border border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.3)] backdrop-blur-md">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-400 shadow-[0_0_8px_#22d3ee]"></span>
            </span>
            <span className="text-[10px] sm:text-xs font-mono font-bold tracking-widest text-cyan-300 uppercase">
              CORE SYSTEM: <span className="text-white">ONLINE</span>
            </span>
          </div>

          {/* Tag de la Universidad */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#070d19]/80 border border-purple-500/30 shadow-[0_0_15px_rgba(168,85,247,0.2)] backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
            <span className="text-[10px] sm:text-xs font-mono font-semibold text-purple-200 tracking-wider uppercase">
              UPLA · ING. DE SISTEMAS · CICLO V
            </span>
          </div>

          {/* Tag de Latencia / Motor */}
          <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#070d19]/70 border border-white/10 text-[10px] font-mono text-slate-400">
            <Binary className="w-3.5 h-3.5 text-emerald-400" />
            <span>MSSQL 2022 · RTT &lt;1ms</span>
          </div>
        </div>

        {/* 2. TÍTULO PRINCIPAL: High-Tech Cyber Gamer */}
        <div className="flex flex-col items-center justify-center text-center max-w-5xl w-full mb-8 relative">
          
          {/* Subtítulo Cyber con Líneas de terminal */}
          <div className="flex items-center gap-3 mb-4">
            <span className="h-[1px] w-8 sm:w-16 bg-gradient-to-r from-transparent to-cyan-400"></span>
            <span className="text-xs sm:text-sm font-mono font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-300 to-purple-400 tracking-[0.25em] sm:tracking-[0.35em] uppercase">
              // ENTERPRISE DATABASE ARCHITECTURE
            </span>
            <span className="h-[1px] w-8 sm:w-16 bg-gradient-to-l from-transparent to-purple-400"></span>
          </div>

          {/* Gran Título Neón */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-[family-name:var(--font-outfit)] font-black text-white tracking-[0.08em] sm:tracking-[0.14em] drop-shadow-[0_15px_30px_rgba(0,0,0,0.95)] leading-tight select-none">
            PORTAFOLIO{" "}
            <span className="relative inline-block">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-400 to-purple-400 drop-shadow-[0_0_40px_rgba(34,211,238,0.8)]">
                ACADÉMICO
              </span>
              {/* Línea de brillo inferior neón animada */}
              <span className="absolute -bottom-2 left-0 w-full h-[3px] bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500 rounded-full shadow-[0_0_15px_rgba(34,211,238,1)] animate-pulse"></span>
            </span>
          </h1>

          {/* Consola Cyber para BASE DE DATOS II con brackets de HUD Gamer */}
          <div className="mt-8 sm:mt-10 flex flex-col items-center justify-center w-full">
            <div className="relative group px-6 sm:px-12 py-3 sm:py-4 rounded-3xl bg-gradient-to-r from-[#070d19]/90 via-[#0B1528]/95 to-[#070d19]/90 border border-cyan-400/50 shadow-[0_0_50px_rgba(34,211,238,0.3)] backdrop-blur-xl transition-all duration-500 hover:shadow-[0_0_70px_rgba(34,211,238,0.5)] hover:border-cyan-300">
              
              {/* Brackets Gamer en las 4 esquinas */}
              <div className="absolute top-1.5 left-2 text-cyan-400 font-mono text-xs opacity-75 font-bold">┌</div>
              <div className="absolute top-1.5 right-2 text-cyan-400 font-mono text-xs opacity-75 font-bold">┐</div>
              <div className="absolute bottom-1.5 left-2 text-cyan-400 font-mono text-xs opacity-75 font-bold">└</div>
              <div className="absolute bottom-1.5 right-2 text-cyan-400 font-mono text-xs opacity-75 font-bold">┘</div>

              <div className="flex items-center gap-3">
                <Database className="w-6 h-6 sm:w-8 sm:h-8 text-cyan-400 animate-pulse" />
                <h2 className="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-[family-name:var(--font-outfit)] font-black text-white tracking-[0.12em] sm:tracking-[0.20em] select-none whitespace-nowrap drop-shadow-[0_0_30px_rgba(34,211,238,0.8)]">
                  BASE DE DATOS{" "}
                  <span className="inline-block font-black text-transparent bg-clip-text bg-gradient-to-b from-cyan-200 via-cyan-400 to-blue-500 drop-shadow-[0_0_35px_rgba(34,211,238,1)] ml-1">
                    II
                  </span>
                </h2>
              </div>
            </div>

            {/* Breve descripción de impacto */}
            <p className="mt-6 text-sm sm:text-base md:text-lg text-slate-300/90 max-w-2xl font-light leading-relaxed">
              Plataforma integral de ingeniería con <span className="text-cyan-300 font-semibold">laboratorios interactivos</span>, 
              arquitectura transaccional, seguridad criptográfica y gestión corporativa en <span className="text-white font-semibold">SQL Server</span>.
            </p>
          </div>
        </div>

        {/* 3. GRID DE ESTADÍSTICAS CYBER HIGH-TECH (4 Métricas Clave) */}
        <div className="w-full max-w-5xl grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 my-8">
          {stats.map((s, index) => {
            const Icon = s.icon;
            const isHovered = activeStat === index;
            return (
              <div 
                key={s.id}
                onMouseEnter={() => setActiveStat(index)}
                onMouseLeave={() => setActiveStat(null)}
                className={`relative rounded-2xl p-4 sm:p-5 bg-gradient-to-b from-[#0c1626]/90 to-[#070d19]/90 border ${s.borderColor} shadow-lg backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 cursor-default text-left overflow-hidden group`}
                style={{
                  boxShadow: isHovered ? `0 0 30px ${s.glowColor}` : '0 4px 20px rgba(0,0,0,0.5)'
                }}
              >
                {/* Esquina iluminada */}
                <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${s.neonColor} opacity-15 blur-xl pointer-events-none group-hover:opacity-30 transition-opacity`}></div>

                <div className="flex items-center justify-between mb-2">
                  <div className={`w-8 h-8 rounded-lg bg-black/40 border border-white/10 flex items-center justify-center ${s.textColor}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-mono font-bold text-slate-400/80 uppercase tracking-widest">
                    MÉTRICA 0{index + 1}
                  </span>
                </div>

                <div className="flex items-baseline gap-1.5 mt-2">
                  <span className="text-2xl sm:text-4xl font-black font-[family-name:var(--font-outfit)] text-white tracking-tight drop-shadow-md">
                    {s.value}
                  </span>
                  <span className={`text-xs sm:text-sm font-bold ${s.textColor} tracking-wide`}>
                    {s.label}
                  </span>
                </div>

                <p className="text-[11px] sm:text-xs text-slate-400 mt-1 line-clamp-1">
                  {s.desc}
                </p>

                {/* Barra de progreso / energía neón al pie */}
                <div className="w-full h-[2px] bg-white/5 rounded-full mt-3 overflow-hidden">
                  <div className={`h-full bg-gradient-to-r ${s.neonColor} w-full group-hover:animate-pulse`}></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 4. CHIPS DE TECNOLOGÍA NEÓN HIGH-TECH */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-4xl mb-8">
          {techBadges.map((badge, idx) => (
            <span 
              key={idx} 
              className={`px-3 py-1 rounded-xl border text-[11px] sm:text-xs font-mono font-semibold tracking-wide backdrop-blur-md shadow-sm transition-all hover:scale-105 ${badge.color}`}
            >
              #{badge.label}
            </span>
          ))}
        </div>

        {/* 5. ESTACIÓN DE COMANDOS: BOTONES INTERACTIVOS GAMER / HIGH-TECH */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 mt-2">
          
          {/* Botón Principal: Laboratorio Interactivo Robot Trainer */}
          <button
            onClick={() => setActiveTab("clausulas")}
            className="group relative inline-flex items-center gap-3.5 px-6 sm:px-8 py-3.5 sm:py-4 rounded-2xl bg-gradient-to-r from-cyan-950/90 via-blue-950/90 to-cyan-950/90 border-2 border-cyan-400 shadow-[0_0_35px_rgba(34,211,238,0.35)] hover:shadow-[0_0_55px_rgba(34,211,238,0.7)] transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden"
          >
            {/* Efecto de destello al pasar el cursor */}
            <div className="absolute inset-0 bg-gradient-to-r from-cyan-400/0 via-cyan-400/20 to-cyan-400/0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>

            <div className="w-10 h-10 rounded-xl border border-cyan-400 p-0.5 bg-black/60 overflow-hidden flex-shrink-0 group-hover:scale-110 group-hover:rotate-6 transition-transform shadow-[0_0_15px_rgba(34,211,238,0.5)]">
              <img src="/BOTS.png" alt="Robot Trainer" className="w-full h-full object-cover scale-110" />
            </div>

            <div className="text-left">
              <div className="text-[10px] sm:text-xs font-mono font-bold text-cyan-300 uppercase tracking-widest flex items-center gap-2">
                <span>LABORATORIO INTERACTIVO</span>
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
              </div>
              <div className="text-sm sm:text-base font-black text-white group-hover:text-cyan-200 transition-colors flex items-center gap-2">
                <span>Cláusulas SQL & Robot Trainer</span>
                <ArrowRight className="w-4 h-4 text-cyan-400 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          </button>

          {/* Botón Secundario: Explorar Unidades (Scroll suave a #unidades) */}
          <button
            onClick={() => scrollToSection("unidades")}
            className="group inline-flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-[#091120]/80 hover:bg-[#0d1a33] border border-blue-500/40 hover:border-blue-400 text-slate-200 hover:text-white shadow-[0_0_20px_rgba(59,130,246,0.2)] hover:shadow-[0_0_35px_rgba(59,130,246,0.4)] transition-all duration-300 hover:-translate-y-1 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
              <Code2 className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="text-[10px] font-mono font-semibold text-blue-300 uppercase tracking-wider">
                PROGRAMA DEL CURSO
              </div>
              <div className="text-sm font-bold text-white group-hover:text-blue-200 transition-colors">
                Ver Unidades (S1 — S17) ↓
              </div>
            </div>
          </button>

          {/* Botón Terciario: Sobre Mí */}
          <button
            onClick={() => scrollToSection("sobre-mi")}
            className="group inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-400/40 text-slate-300 hover:text-white transition-all duration-300 hover:-translate-y-0.5 cursor-pointer text-xs font-semibold"
          >
            <Server className="w-4 h-4 text-cyan-400 group-hover:rotate-12 transition-transform" />
            <span>Sobre el Desarrollador</span>
          </button>

        </div>

      </div>

    </div>
  );
}
