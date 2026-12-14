import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function encodeRepoPath(filePath: string): string {
  return filePath
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export async function GET() {
  try {
    const GITHUB_OWNER = process.env.GITHUB_OWNER?.trim();
    const GITHUB_REPO = process.env.GITHUB_REPO?.trim();
    const GITHUB_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();
    const GITHUB_TOKEN = process.env.GITHUB_TOKEN?.trim();

    // Group files by actividadId
    const filesByActivity: Record<string, any[]> = {};
    const seenPaths = new Set<string>();

    const addFileObj = (actividadId: string, filePath: string, sha: string = '') => {
      if (seenPaths.has(filePath)) return;
      seenPaths.add(filePath);

      const parts = filePath.split('/');
      const fileName = parts.slice(2).join('/');
      const realName = fileName.replace(/^\d+-/, '');

      let isLink = false;
      let linkUrl = '';
      let displayName = realName;

      // Detectar si es un enlace web (.link.html o .url)
      if (realName.endsWith('.link.html') || realName.endsWith('.url')) {
        isLink = true;
        displayName = realName.replace(/\.link\.html$/, '').replace(/\.url$/, '').replace(/_/g, ' ');

        // Intentar leer la URL de destino del archivo local
        const localFullPath = path.join(process.cwd(), filePath);
        if (fs.existsSync(localFullPath)) {
          try {
            const content = fs.readFileSync(localFullPath, 'utf-8');
            const targetMatch = content.match(/<!--\s*WEB_LINK_TARGET:\s*(.*?)\s*-->/) || content.match(/URL=(.*)/);
            if (targetMatch && targetMatch[1]) {
              linkUrl = targetMatch[1].trim();
            }
          } catch {
            // ignorar
          }
        }
      }

      const fileObj = {
        name: realName,
        displayName: displayName,
        isLink: isLink,
        linkUrl: linkUrl,
        url: `/api/files/raw?path=${encodeURIComponent(filePath)}&name=${encodeURIComponent(realName)}`,
        rawGithubUrl: GITHUB_OWNER && GITHUB_REPO
          ? `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/${GITHUB_BRANCH}/${encodeRepoPath(filePath)}`
          : '',
        path: filePath,
        sha: sha
      };

      if (!filesByActivity[actividadId]) {
        filesByActivity[actividadId] = [];
      }
      filesByActivity[actividadId].push(fileObj);
    };

    // 1. Fetch from GitHub Tree API (if config is set)
    let githubLoaded = false;
    if (GITHUB_OWNER && GITHUB_REPO) {
      try {
        const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/git/trees/${GITHUB_BRANCH}?recursive=1`;
        const headers: Record<string, string> = { 'User-Agent': 'PortfolioApp' };
        if (GITHUB_TOKEN) {
          headers['Authorization'] = `Bearer ${GITHUB_TOKEN}`;
        }

        let response = await fetch(url, { headers, cache: 'no-store' });

        // Fallback for public repos if token failed/expired
        if ((response.status === 401 || response.status === 403) && GITHUB_TOKEN) {
          response = await fetch(url, { headers: { 'User-Agent': 'PortfolioApp' }, cache: 'no-store' });
        }

        if (response.ok) {
          const data = await response.json();
          const allFiles = data.tree || [];
          const uploadFiles = allFiles.filter((file: any) => file.path.startsWith('uploads/') && file.type === 'blob');

          uploadFiles.forEach((file: any) => {
            const parts = file.path.split('/');
            if (parts.length >= 3) {
              const actividadId = parts[1]; // e.g. u1_s1, u2_s5
              addFileObj(actividadId, file.path, file.sha);
            }
          });
          githubLoaded = true;
        }
      } catch (err) {
        console.warn('GitHub Tree API fetch failed, will rely on local folder if present:', err);
      }
    }

    // 2. Fallback to local uploads directory ONLY if GitHub Tree API was not loaded
    // (Prevents immutable Vercel build snapshots or stale local files from resurrecting deleted files)
    if (!githubLoaded) {
      try {
        const localUploadsDir = path.join(process.cwd(), 'uploads');
        if (fs.existsSync(localUploadsDir)) {
          const actDirs = fs.readdirSync(localUploadsDir, { withFileTypes: true });
          for (const actDir of actDirs) {
            if (actDir.isDirectory()) {
              const actPath = path.join(localUploadsDir, actDir.name);
              const files = fs.readdirSync(actPath, { withFileTypes: true });
              for (const file of files) {
                if (file.isFile()) {
                  const relPath = `uploads/${actDir.name}/${file.name}`.replace(/\\/g, '/');
                  addFileObj(actDir.name, relPath, '');
                }
              }
            }
          }
        }
      } catch (err) {
        console.warn('Local uploads scan warning:', err);
      }
    }

    return NextResponse.json(
      { files: filesByActivity },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        }
      }
    );

  } catch (error) {
    console.error("Server error:", error);
    return NextResponse.json({ error: "Internal server error", files: {} }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { path: filePath, sha: initialSha } = await request.json();

    if (!filePath || filePath.includes('..') || !filePath.startsWith('uploads/')) {
      return NextResponse.json({ error: "Ruta de archivo inválida." }, { status: 400 });
    }

    const isVercel = Boolean(process.env.VERCEL);

    // Delete locally if exists
    let localDeleted = false;
    try {
      const relSubPath = filePath.replace(/^uploads[\\/]/, '');
      const localFullPath = path.join(process.cwd(), 'uploads', relSubPath);
      if (fs.existsSync(localFullPath)) {
        fs.unlinkSync(localFullPath);
        localDeleted = true;
      }
    } catch (err) {
      console.warn('Local file delete warning:', err);
    }

    const GITHUB_TOKEN = process.env.GITHUB_TOKEN?.trim();
    const GITHUB_OWNER = process.env.GITHUB_OWNER?.trim();
    const GITHUB_REPO = process.env.GITHUB_REPO?.trim();
    const GITHUB_BRANCH = (process.env.GITHUB_BRANCH || 'main').trim();

    if (GITHUB_TOKEN && GITHUB_OWNER && GITHUB_REPO) {
      const encodedPath = encodeRepoPath(filePath);
      const url = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${encodedPath}`;
      let sha = initialSha;
      let notFoundOnGithub = false;

      // Resolve sha from GitHub if missing
      if (!sha) {
        try {
          const infoRes = await fetch(`${url}?ref=${GITHUB_BRANCH}`, {
            headers: {
              'Authorization': `Bearer ${GITHUB_TOKEN}`,
              'User-Agent': 'PortfolioApp',
            },
            cache: 'no-store',
          });
          if (infoRes.ok) {
            const infoData = await infoRes.json();
            sha = infoData?.sha || '';
          } else if (infoRes.status === 404) {
            notFoundOnGithub = true;
          }
        } catch {
          // ignore lookup failure
        }
      }

      if (notFoundOnGithub) {
        return NextResponse.json({ success: true, alreadyDeleted: true, localDeleted });
      }

      if (sha) {
        const attemptDelete = (targetSha: string) =>
          fetch(url, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${GITHUB_TOKEN}`,
              'Content-Type': 'application/json',
              'User-Agent': 'PortfolioApp',
            },
            body: JSON.stringify({
              message: `Delete file: ${filePath}`,
              sha: targetSha,
              branch: GITHUB_BRANCH,
            }),
          });

        let response = await attemptDelete(sha);

        // Retry once on 409 conflict with fresh sha
        if (response.status === 409) {
          const infoRes = await fetch(`${url}?ref=${GITHUB_BRANCH}`, {
            headers: {
              'Authorization': `Bearer ${GITHUB_TOKEN}`,
              'User-Agent': 'PortfolioApp',
            },
            cache: 'no-store',
          });
          if (infoRes.ok) {
            const infoData = await infoRes.json();
            if (infoData?.sha) {
              response = await attemptDelete(infoData.sha);
            }
          } else if (infoRes.status === 404) {
            return NextResponse.json({ success: true, alreadyDeleted: true, localDeleted });
          }
        }

        if (response.status === 404) {
          return NextResponse.json({ success: true, alreadyDeleted: true, localDeleted });
        }

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          console.error("GitHub API Error on delete:", data);
          if (isVercel || !localDeleted) {
            return NextResponse.json({ error: "No se pudo eliminar en GitHub", details: data }, { status: response.status });
          }
        }

        return NextResponse.json({ success: true, data });
      } else if (isVercel) {
        return NextResponse.json({ error: "No se encontró el archivo en GitHub para eliminarlo." }, { status: 404 });
      }
    } else if (isVercel) {
      return NextResponse.json({ error: "GITHUB_TOKEN no configurado en Vercel." }, { status: 500 });
    }

    return NextResponse.json({ success: true, localDeleted });

  } catch (error) {
    console.error("Server error during delete:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
