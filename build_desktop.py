#!/usr/bin/env python3
"""Prepara desktop_dist/ y compila o ejecuta Herbario vivo STUDIO (Tauri v2 portable .exe).

Uso:
  python build_desktop.py             -> Compila el ejecutable portable HerbarioVivoStudio.exe
  python build_desktop.py --dev       -> Compila rápido en modo desarrollo y abre la ventana
  python build_desktop.py --prepare   -> Solo actualiza index.html y desktop_dist/
"""
import argparse
import os
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent
DIST = ROOT / "desktop_dist"
TAURI_MANIFEST = ROOT / "src-tauri" / "Cargo.toml"
PORTABLE_EXE = ROOT / "HerbarioVivoStudio.exe"


def find_vcvars64() -> pathlib.Path | None:
    """Locate Visual Studio vcvars64.bat (supports VS 2019 / 2022 / 2026 / BuildTools)."""
    vswhere = pathlib.Path(r"C:\Program Files (x86)\Microsoft Visual Studio\Installer\vswhere.exe")
    if vswhere.exists():
        try:
            r = subprocess.run(
                [str(vswhere), "-latest", "-prerelease", "-products", "*", "-property", "installationPath"],
                capture_output=True, text=True, check=False,
            )
            inst = r.stdout.strip()
            if inst:
                cand = pathlib.Path(inst) / "VC" / "Auxiliary" / "Build" / "vcvars64.bat"
                if cand.exists():
                    return cand
        except Exception:
            pass
    for base in (pathlib.Path(r"C:\Program Files\Microsoft Visual Studio"), pathlib.Path(r"C:\Program Files (x86)\Microsoft Visual Studio")):
        if not base.exists():
            continue
        for cand in sorted(base.glob("*/*/VC/Auxiliary/Build/vcvars64.bat"), reverse=True):
            return cand
    return None


def msvc_env() -> dict[str, str]:
    """Return process environment augmented with MSVC x64 toolchain if link.exe is not already on PATH."""
    env = os.environ.copy()
    if shutil.which("link.exe") and shutil.which("rc.exe"):
        return env
    vcvars = find_vcvars64()
    if not vcvars:
        return env
    print(f"      Cargando entorno MSVC: {vcvars}")
    r = subprocess.run(
        f'call "{vcvars}" >nul 2>&1 && set',
        shell=True, capture_output=True, text=True, check=False,
    )
    for line in r.stdout.splitlines():
        if "=" in line:
            k, v = line.split("=", 1)
            env[k] = v
    return env


def prepare_frontend() -> None:
    print("[1/3] Compilando index.html desde src/...")
    subprocess.run([sys.executable, str(ROOT / "build.py")], cwd=ROOT, check=True)
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / "index.html", DIST / "index.html")
    shutil.copytree(ROOT / "lib", DIST / "lib")
    kb = sum(p.stat().st_size for p in DIST.rglob("*") if p.is_file()) / 1024
    print(f"      desktop_dist listo ({kb:.1f} KB)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dev", action="store_true", help="Ejecuta en modo desarrollo rápido (cargo run)")
    ap.add_argument("--prepare", action="store_true", help="Solo regenera index.html y desktop_dist/")
    ap.add_argument("--offline", action="store_true", help="Usa solo crates locales en caché")
    args = ap.parse_args()

    prepare_frontend()
    if args.prepare:
        return

    env = msvc_env()
    extra = ["--offline"] if args.offline else []

    if args.dev:
        print("[2/2] Lanzando Herbario vivo STUDIO en modo desarrollo (Tauri v2)...")
        subprocess.run(["cargo", "run", *extra, "--manifest-path", str(TAURI_MANIFEST)], cwd=ROOT, env=env, check=True)
        return

    print("[2/3] Compilando binario nativo Rust + WebView2 (release portable)...")
    subprocess.run(
        ["cargo", "build", "--release", *extra, "--manifest-path", str(TAURI_MANIFEST)],
        cwd=ROOT, env=env, check=True,
    )

    built = ROOT / "src-tauri" / "target" / "release" / "herbario-vivo-studio.exe"
    if not built.exists():
        raise SystemExit(f"No se encontró el binario compilado en {built}")

    shutil.copy2(built, PORTABLE_EXE)
    size_mb = PORTABLE_EXE.stat().st_size / (1024 * 1024)
    print(f"[3/3] Listo: {PORTABLE_EXE} ({size_mb:.2f} MB — ejecutable portable 100 % autocontenido)")


if __name__ == "__main__":
    main()
