import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

function encodeRepoPath(filePath: string): string {
  return filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function sanitizeFileName(rawName: string): string {
  const baseName = path.basename(rawName).trim();
  const cleaned = baseName
    .replace(/[\\/#?%*:|"<>]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || `archivo_${Date.now()}`;
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';
    const isVercel = Boolean(process.env.VERCEL);

    const GITHUB_TOKEN = process.env.GITHUB_TOKEN?.trim();
    const GITHUB_OWNER = process.env.GITHUB_OWNER?.trim();
    const GITHUB_REPO = process.env.GITHUB_REPO?.trim();
    const GITHUB_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();

    // CASO 1: Registro de Enlace / Link Web (JSON)
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const { linkUrl, linkTitle, actividadId } = body;

      if (!linkUrl || !actividadId || !/^[a-zA-Z0-9_-]+$/.test(actividadId)) {
        return NextResponse.json({ error: "URL y Actividad válida son obligatorias." }, { status: 400 });
      }

      const cleanTitle = (linkTitle || 'Enlace_Web')
        .trim()
        .replace(/[^\w\s\-\.\u00C0-\u017F]/gi, '')
        .replace(/\s+/g, '_')
        .slice(0, 60) || 'Enlace_Web';

      const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <!-- WEB_LINK_TARGET: ${linkUrl} -->
  <!-- WEB_LINK_TITLE: ${linkTitle || 'Enlace Web'} -->
  <title>${linkTitle || 'Enlace Web'}</title>
  <meta http-equiv="refresh" content="0; url=${linkUrl}">
  <style>
    body {
      background: #070d17;
      color: #f1f5f9;
      font-family: system-ui, -apple-system, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      margin: 0;
      padding: 20px;
    }
    .card {
      background: #0f172a;
      border: 1px solid rgba(34, 211, 238, 0.3);
      border-radius: 1.5rem;
      padding: 2.5rem;
      max-width: 480px;
      text-align: center;
      box-shadow: 0 0 40px rgba(34, 211, 238, 0.15);
    }
    h2 { margin: 0 0 1rem; color: #fff; font-size: 1.5rem; }
    p { color: #94a3b8; font-size: 0.95rem; margin-bottom: 1.5rem; word-break: break-all; }
    a.btn {
      display: inline-block;
      background: linear-gradient(135deg, #06b6d4, #3b82f6);
      color: #fff;
      padding: 0.75rem 1.5rem;
      border-radius: 0.75rem;
      text-decoration: none;
      font-weight: bold;
    }
  </style>
</head>
<body>
  <div class="card">
    <div style="font-size: 3rem; margin-bottom: 1rem;">🌐</div>
    <h2>${linkTitle || 'Enlace Web'}</h2>
    <p>Redirigiendo a: <br/><a href="${linkUrl}" style="color:#22d3ee;" target="_blank">${linkUrl}</a></p>
    <a class="btn" href="${linkUrl}" target="_blank" rel="noopener noreferrer">Abrir Página Web</a>
  </div>
  <script>window.location.href = "${linkUrl.replace(/"/g, '\\"')}";</script>
</body>
</html>`;

      const fileName = `${Date.now()}-${cleanTitle}.link.html`;
      const filePath = `uploads/${actividadId}/${fileName}`;
      const buffer = Buffer.from(htmlContent, 'utf-8');
      const base64Content = buffer.toString('base64');

      let localSaved = false;
      try {
        const localDir = path.join(process.cwd(), 'uploads', actividadId);
        if (!fs.existsSync(localDir)) {
          fs.mkdirSync(localDir, { recursive: true });
        }
        fs.writeFileSync(path.join(process.cwd(), filePath), buffer);
        localSaved = true;
      } catch (err) {
        console.warn("Local write warning for link:", err);
      }

      let githubUploaded = false;
      let githubSha = '';
      let githubError = '';
      let githubStatus = 500;

      if (GITHUB_TOKEN && GITHUB_OWNER && GITHUB_REPO) {
        try {
          const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${encodeRepoPath(filePath)}`;
          const response = await fetch(url, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${GITHUB_TOKEN}`,
              'Content-Type': 'application/json',
              'User-Agent': 'PortfolioApp',
            },
            body: JSON.stringify({
              message: `Add web link: ${linkTitle || cleanTitle} for ${actividadId}`,
              content: base64Content,
              branch: GITHUB_BRANCH,
            }),
          });

          if (response.ok) {
            const ghData = await response.json();
            githubUploaded = true;
            githubSha = ghData?.content?.sha || '';
          } else {
            githubStatus = response.status;
            const errBody = await response.text();
            githubError = `GitHub respondió (${response.status}): ${errBody}`;
            console.warn("GitHub link sync warning:", githubError);
          }
        } catch (err: any) {
          githubError = err?.message || 'Error de conexión con GitHub';
          console.warn("GitHub link sync error:", err);
        }
      } else {
        githubError = 'Faltan variables GITHUB_TOKEN, GITHUB_OWNER o GITHUB_REPO en el servidor.';
      }

      if ((isVercel && !githubUploaded) || (!localSaved && !githubUploaded)) {
        return NextResponse.json(
          { error: githubError || 'No se pudo guardar el enlace en el servidor.' },
          { status: githubStatus >= 400 ? githubStatus : 500 }
        );
      }

      const realName = `${cleanTitle}.link.html`;
      return NextResponse.json({
        success: true,
        filePath,
        isLink: true,
        linkUrl,
        localSaved,
        githubUploaded,
        warning: !githubUploaded && localSaved ? githubError : undefined,
        file: {
          name: realName,
          displayName: cleanTitle.replace(/_/g, ' '),
          isLink: true,
          linkUrl,
          url: `/api/files/raw?path=${encodeURIComponent(filePath)}&name=${encodeURIComponent(realName)}`,
          rawGithubUrl: GITHUB_OWNER && GITHUB_REPO
            ? `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${encodeRepoPath(filePath)}`
            : '',
          path: filePath,
          sha: githubSha,
        }
      });
    }

    // CASO 2: Subida de Archivos (FormData)
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const actividadId = formData.get('actividadId') as string;

    if (!file || !actividadId || !/^[a-zA-Z0-9_-]+$/.test(actividadId)) {
      return NextResponse.json({ error: "El archivo y una semana válida son obligatorios." }, { status: 400 });
    }

    const safeName = sanitizeFileName(file.name);
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Content = buffer.toString('base64');
    const filePath = `uploads/${actividadId}/${Date.now()}-${safeName}`;

    // 1. Guardar en local si el sistema de archivos lo permite
    let localSaved = false;
    try {
      const localDir = path.join(process.cwd(), 'uploads', actividadId);
      if (!fs.existsSync(localDir)) {
        fs.mkdirSync(localDir, { recursive: true });
      }
      fs.writeFileSync(path.join(process.cwd(), filePath), buffer);
      localSaved = true;
    } catch (err) {
      console.warn("Local write warning:", err);
    }

    // 2. Subir a GitHub (repositorio persistente)
    let githubUploaded = false;
    let githubSha = '';
    let githubError = '';
    let githubStatus = 500;

    if (GITHUB_TOKEN && GITHUB_OWNER && GITHUB_REPO) {
      try {
        const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${encodeRepoPath(filePath)}`;
        const response = await fetch(url, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${GITHUB_TOKEN}`,
            'Content-Type': 'application/json',
            'User-Agent': 'PortfolioApp',
          },
          body: JSON.stringify({
            message: `Upload file: ${safeName} for ${actividadId}`,
            content: base64Content,
            branch: GITHUB_BRANCH,
          }),
        });

        if (response.ok) {
          const ghData = await response.json();
          githubUploaded = true;
          githubSha = ghData?.content?.sha || '';
        } else {
          githubStatus = response.status;
          let parsedMsg = '';
          try {
            const errJson = await response.json();
            parsedMsg = errJson?.message || JSON.stringify(errJson);
          } catch {
            parsedMsg = await response.text();
          }
          githubError = response.status === 401
            ? 'El token de GitHub (GITHUB_TOKEN) expiró o es inválido (401).'
            : `Error de GitHub (${response.status}): ${parsedMsg}`;
          console.warn("GitHub upload failed:", githubError);
        }
      } catch (err: any) {
        githubError = err?.message || 'Error de red al conectar con GitHub.';
        console.warn("GitHub upload error:", err);
      }
    } else {
      githubError = 'Configuración de GitHub incompleta (GITHUB_TOKEN/OWNER/REPO).';
    }

    if ((isVercel && !githubUploaded) || (!localSaved && !githubUploaded)) {
      return NextResponse.json(
        { error: githubError || 'No se pudo guardar el archivo en el almacenamiento persistente.' },
        { status: githubStatus >= 400 ? githubStatus : 500 }
      );
    }

    return NextResponse.json({
      success: true,
      filePath,
      localSaved,
      githubUploaded,
      warning: !githubUploaded && localSaved ? `Guardado localmente, pero no se sincronizó a GitHub: ${githubError}` : undefined,
      file: {
        name: safeName,
        displayName: safeName,
        isLink: false,
        linkUrl: '',
        url: `/api/files/raw?path=${encodeURIComponent(filePath)}&name=${encodeURIComponent(safeName)}`,
        rawGithubUrl: GITHUB_OWNER && GITHUB_REPO
          ? `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${encodeRepoPath(filePath)}`
          : '',
        path: filePath,
        sha: githubSha,
      }
    });

  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json({ error: "Error interno del servidor al procesar el archivo." }, { status: 500 });
  }
}
