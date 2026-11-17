import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type') || '';

    // CASO 1: Registro de Enlace / Link Web (JSON)
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const { linkUrl, linkTitle, actividadId } = body;

      if (!linkUrl || !actividadId) {
        return NextResponse.json({ error: "URL y Actividad son obligatorias." }, { status: 400 });
      }

      const cleanTitle = (linkTitle || 'Enlace_Web')
        .trim()
        .replace(/[^\w\s\-\.\u00C0-\u017F]/gi, '')
        .replace(/\s+/g, '_')
        .slice(0, 60);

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

      // 1. Guardar localmente
      try {
        const localDir = path.join(process.cwd(), 'uploads', actividadId);
        if (!fs.existsSync(localDir)) {
          fs.mkdirSync(localDir, { recursive: true });
        }
        fs.writeFileSync(path.join(process.cwd(), filePath), buffer);
      } catch (err) {
        console.error("Local write error for link:", err);
      }

      // 2. Intentar respaldar en GitHub si hay credenciales válidas
      const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
      const GITHUB_OWNER = process.env.GITHUB_OWNER; 
      const GITHUB_REPO = process.env.GITHUB_REPO;
      const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';

      if (GITHUB_TOKEN && GITHUB_OWNER && GITHUB_REPO) {
        try {
          const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}`;
          await fetch(url, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${GITHUB_TOKEN}`,
              'Content-Type': 'application/json',
              'User-Agent': 'PortfolioApp',
            },
            body: JSON.stringify({
              message: `Add web link: ${linkTitle} for ${actividadId}`,
              content: base64Content,
              branch: GITHUB_BRANCH,
            }),
          });
        } catch (err) {
          console.warn("GitHub link sync warning (local saved):", err);
        }
      }

      return NextResponse.json({ success: true, filePath, isLink: true, linkUrl });
    }

    // CASO 2: Subida de Archivos (FormData)
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const actividadId = formData.get('actividadId') as string;

    if (!file) {
      return NextResponse.json({ error: "File is required." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const base64Content = buffer.toString('base64');
    const filePath = `uploads/${actividadId}/${Date.now()}-${file.name}`;

    // 1. Guardar siempre en local primero
    try {
      const localDir = path.join(process.cwd(), 'uploads', actividadId);
      if (!fs.existsSync(localDir)) {
        fs.mkdirSync(localDir, { recursive: true });
      }
      fs.writeFileSync(path.join(process.cwd(), filePath), buffer);
    } catch (err) {
      console.warn("Local write error:", err);
    }

    // 2. Intentar subir a GitHub
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
    const GITHUB_OWNER = process.env.GITHUB_OWNER; 
    const GITHUB_REPO = process.env.GITHUB_REPO;
    const GITHUB_BRANCH = process.env.GITHUB_BRANCH || 'main';

    let githubUploaded = false;
    if (GITHUB_TOKEN && GITHUB_OWNER && GITHUB_REPO) {
      try {
        const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${filePath}`;
        const response = await fetch(url, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${GITHUB_TOKEN}`,
            'Content-Type': 'application/json',
            'User-Agent': 'PortfolioApp',
          },
          body: JSON.stringify({
            message: `Upload file: ${file.name} for ${actividadId}`,
            content: base64Content,
            branch: GITHUB_BRANCH,
          }),
        });

        if (response.ok) {
          githubUploaded = true;
        } else {
          console.warn("GitHub upload returned non-ok, but saved locally:", await response.text());
        }
      } catch (err) {
        console.warn("GitHub upload error (saved locally):", err);
      }
    }

    return NextResponse.json({ success: true, filePath, githubUploaded });

  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
