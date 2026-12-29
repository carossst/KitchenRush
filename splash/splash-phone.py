#!/usr/bin/env python3
"""Ouvre Dink Duel Splash sur ton téléphone, par le Wi-Fi de la maison.

Usage : python3 splash-phone.py     (Ctrl+C pour arrêter)
Seuls les fichiers du prototype sont servis. Rien ne part sur internet.
"""
import http.server
import os
import socket
import webbrowser

PORT = 8150
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILES = {"index.html", "splash/splash.js", "splash/splash-engine.js", "splash/splash-audio.js", "splash/characters.js", "qr-vendor.js"}


def lan_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))  # aucun paquet n'est envoyé
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


URL = "http://%s:%d/index.html" % (lan_ip(), PORT)
QR_PAGE = """<!doctype html><meta charset="utf-8"><title>QR Dink Duel Splash</title>
<body style="font:20px system-ui;text-align:center;padding:30px;background:#fff;color:#111">
<h1>Scanne avec ton téléphone</h1><div id="q"></div><p>%s</p><p>Même Wi-Fi que ce Mac.</p>
<script src="qr-vendor.js"></script>
<script>var q=qrcode(0,'M');q.addData('%s');q.make();document.getElementById('q').innerHTML=q.createSvgTag(8,16);</script>""" % (URL, URL)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def send_head(self):
        path = self.path.split("?")[0]
        if path in ("/", "/qr"):
            if path == "/":
                self.path = "/index.html"
                return super().send_head()
            body = QR_PAGE.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            import io
            return io.BytesIO(body)
        if path.lstrip("/") not in FILES:
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    server = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    print("\nSur ton téléphone (même Wi-Fi) :  %s\nQR code : la page qui s'ouvre sur ton Mac.\nCtrl+C pour arrêter.\n" % URL)
    webbrowser.open("http://127.0.0.1:%d/qr" % PORT)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
