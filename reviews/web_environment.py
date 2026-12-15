"""Portable local server for the archived Windows Playwright probes."""
import contextlib
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
from threading import Thread

CHROME = os.environ.get('CHROME_PATH') or shutil.which('chrome') or 'chrome'
NODE = os.environ.get('NODE_PATH_BIN') or shutil.which('node') or 'node'

@contextlib.contextmanager
def serve(folder, port=0):
    root = Path(folder).resolve(strict=True)
    handler = partial(SimpleHTTPRequestHandler,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',port),handler) as server:
        worker=Thread(target=server.serve_forever,daemon=True)
        worker.start()
        try:
            yield server.server_address[1]
        finally:
            server.shutdown()
            worker.join()
