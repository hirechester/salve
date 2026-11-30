"""Preview the production build locally; proxy API calls with system TLS trust."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import json

ROOT = Path(__file__).resolve().parent.parent / '.cloudflare/output/v1/workers/default/assets'
UPSTREAM = 'https://salve.me-9a6.workers.dev'

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def api(self):
        body = self.rfile.read(int(self.headers.get('Content-Length', 0))) if self.command == 'POST' else None
        headers = {key: self.headers[key] for key in ['Origin', 'Content-Type', 'User-Agent'] if key in self.headers}
        if headers.get('Origin') == 'http://localhost:3000':
            headers['Origin'] = UPSTREAM
        request = Request(UPSTREAM + self.path, data=body, method=self.command, headers=headers)
        try:
            response = urlopen(request, timeout=20)
        except HTTPError as error:
            response = error
        except Exception:
            self.send_response(502)
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(json.dumps({'error': 'Preview upstream unavailable'}).encode())
            return
        with response:
            self.send_response(response.status)
            self.send_header('Content-Type', response.headers.get('Content-Type', 'application/json'))
            self.end_headers()
            self.wfile.write(response.read())

    def do_GET(self):
        return self.api() if self.path.startswith('/api/') else super().do_GET()

    def do_POST(self):
        return self.api() if self.path.startswith('/api/') else self.send_error(405)

if __name__ == '__main__':
    print('Salve production preview: http://localhost:3000', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 3000), Handler).serve_forever()
