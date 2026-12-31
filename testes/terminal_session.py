"""Exercise the interactive CLI over a real Linux pseudo-terminal in a disposable project."""
from pathlib import Path
import fcntl
import json
import os
import pty
import select
import struct
import subprocess
import sys
import tempfile
import termios
import time

CLI = Path(__file__).resolve().parents[1] / "motor" / "fabrica.mjs"


class Terminal:
    def __init__(self, project, env):
        self.stream, child = pty.openpty()
        self.pending = b""
        fcntl.ioctl(child, termios.TIOCSWINSZ, struct.pack("HHHH", 34, 94, 0, 0))
        try:
            self.proc = subprocess.Popen([sys.argv[1], CLI, "assistente", project],
                                         cwd=project, env=env, stdin=child, stdout=child, stderr=child)
        finally:
            os.close(child)

    def until(self, label):
        marker = label.encode()
        end = time.monotonic() + 10
        while marker not in self.pending:
            if not select.select([self.stream], [], [], max(0, end-time.monotonic()))[0]:
                raise AssertionError("Terminal did not show " + label)
            try:
                chunk = os.read(self.stream, 16384)
            except OSError:
                chunk = b""
            if not chunk:
                raise AssertionError("Terminal closed before " + label)
            self.pending += chunk
        output, _, self.pending = self.pending.partition(marker)
        return output.decode("utf-8")

    def send(self, key):
        os.write(self.stream, key.encode())

    def finish(self):
        self.send("S")
        self.until("Enter cancela > ")
        self.send("\r")
        self.until("Escolha > ")
        self.send("S")
        self.until("Enter cancela > ")
        self.send("S")
        assert self.proc.wait(timeout=6) == 0

    def close(self):
        if self.proc.poll() is None:
            self.proc.terminate()
            self.proc.wait(timeout=5)
        os.close(self.stream)


def guided(root, env):
    def git(*args):
        return subprocess.check_output(["git", *args], cwd=root, env=env)
    git("init", "-q", "-b", "main")
    (root / "pyproject.toml").write_text("[project]\nname='fixture'\n", encoding="utf-8")
    git("add", "pyproject.toml")
    git("-c", "user.name=Test", "-c", "user.email=local@example.invalid", "commit", "-qm", "Base")
    (root / "spec.md").write_text("# RAG\nUse only the fictitious material. PRIVATE_FIXTURE", encoding="utf-8")
    before = git("status", "--porcelain")
    tty = Terminal(root, env)
    try:
        tty.until("Escolha > ")
        tty.send("N")
        screen = tty.until("Enter volta > ")
        assert screen.count("1/4") == 1, "Project inspection was printed more than once"
        assert screen.count("2/4") == 1, "Document selection was printed more than once"
        assert "PRIVATE_FIXTURE" not in screen and "127.0.0.1" not in screen
        assert "Python" in screen and "RAG" in screen
        tty.send("\r")
        tty.until("Escolha > ")
        tty.finish()
        assert git("status", "--porcelain") == before
        assert not (root / ".factory/sprint-01").exists()
    finally:
        tty.close()


def paused_review(root, env):
    plan = root / ".factory/sprint-01"
    pause = plan / "execucao/PAUSAR"
    saved = {item: item.read_bytes() for item in plan.rglob("*") if item.is_file()}
    tty = Terminal(root, env)
    try:
        assert "Consultar os cartões salvos" in tty.until("Escolha > ")
        tty.send("N")
        screen = tty.until("Enter mantém o plano > ")
        assert "Conferindo o plano salvo" in screen and "G autoriza" not in screen
        pause.write_bytes(b"fixture")
        tty.send("A")
        paused = tty.until("Escolha > ")
        assert "Confirmação suspensa" in paused
        assert pause.read_bytes() == b"fixture"
        pause.unlink()  # Only the synthetic user's own pause.
        tty.send("D")
        assert "Consultar os cartões salvos" in tty.until("Escolha > ")
        tty.send("N")
        assert "Conferindo o plano salvo" in tty.until("Enter mantém o plano > ")
        tty.send("\r")
        assert "Plano preservado" in tty.until("Escolha > ")
        tty.finish()
        assert saved == {item: item.read_bytes() for item in plan.rglob("*") if item.is_file()}
    finally:
        tty.close()


if len(sys.argv) == 3:
    paused_review(Path(sys.argv[2]), dict(PATH=os.environ["PATH"], HOME=os.environ["HOME"],
                  TERM="xterm", NO_COLOR="1", LC_ALL="C.UTF-8", FACTORY_MOTION="0", FACTORY_SOUND="0"))
    sys.exit(0)


with tempfile.TemporaryDirectory() as temp:
    environment = dict(PATH=os.environ["PATH"], HOME=temp, TERM="xterm", NO_COLOR="1",
                       LC_ALL="C.UTF-8", FACTORY_MOTION="0", FACTORY_SOUND="0")
    root = Path(temp) / "Example project"
    root.mkdir()
    guided(root, environment)
    workspace = Path(temp) / "Team"
    workspace.mkdir()
    projects = []
    for name in ("example-api", "example-web"):
        target = workspace / name
        subprocess.check_call(["git", "clone", "--quiet", "--no-local", root, target], env=environment)
        projects.append({"id":name, "pasta":name, "depende":[]})
    (workspace / "factory.workspace.json").write_text(json.dumps({"versao":1, "repositorios":projects}))
    tty = Terminal(workspace, environment)
    try:
        tty.until("Escolha > ")
        tty.send("A")
        assert "127.0.0.1" not in tty.until("Painel aberto")
        tty.send("\r")
        tty.until("Escolha > ")
        tty.finish()
        assert len(list((workspace / ".factory").glob("coord-*.json"))) == 1
        for project in projects:
            assert not (workspace / project["id"] / ".factory").exists()
    finally:
        tty.close()
    empty = Path(temp) / "No commits"
    empty.mkdir()
    tty = Terminal(empty, environment)
    try:
        tty.until("Escolha > ")
        tty.send("\r")
        tty.until("Escolha > ")
        assert not (empty / ".factory").exists()
        tty.send("A")
        tty.until("Escolha > ")
        assert (empty / ".factory/.gitignore").read_text().strip() == "*"
        assert not (empty / ".git").exists()
        tty.send("B")
        tty.until("projeto > ")
        tty.send(str(root) + "\r")
        assert "Preparação guiada" in tty.until("Escolha > ")
        tty.send("B")
        tty.until("projeto > ")
        tty.send("\r")
        assert "Preparação guiada" in tty.until("Escolha > ")
        tty.finish()
    finally:
        tty.close()
