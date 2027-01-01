"""Exercise the interactive CLI over Linux PTY or Windows ConPTY in disposable projects."""
from pathlib import Path
import json
import os
import re
import select
import subprocess
import sys
import tempfile
import time

CLI = Path(__file__).resolve().parents[1] / "motor" / "fabrica.mjs"
WINDOWS = sys.platform == "win32"
if WINDOWS:
    from winpty import Backend, PtyProcess
else:
    import fcntl
    import pty
    import struct
    import termios


def isolated_env(folder):
    home = str(Path(folder).resolve())
    env = dict(PATH=os.environ["PATH"], HOME=home, TERM="xterm", FACTORY_LANG="pt-BR", NO_COLOR="1",
               LC_ALL="C.UTF-8", FACTORY_MOTION="0", FACTORY_SOUND="0", FACTORY_BROWSER="0")
    if WINDOWS:
        for key in ("SystemRoot", "COMSPEC", "PATHEXT", "WINDIR"):
            env[key] = os.environ[key]
        env.update(USERPROFILE=home, TMP=home, TEMP=home, GIT_CONFIG_NOSYSTEM="1")
    return env


class Terminal:
    def __init__(self, project, env, cli=CLI):
        self.pending = b""
        if WINDOWS:
            self.proc = PtyProcess.spawn(
                [sys.argv[1], str(cli), "assistente", str(project)], cwd=str(project), env=env,
                dimensions=(48, 112), backend=str(Backend.ConPTY))
            self.stream = self.proc
            return
        self.stream, child = pty.openpty()
        fcntl.ioctl(child, termios.TIOCSWINSZ, struct.pack("HHHH", 34, 94, 0, 0))
        try:
            self.proc = subprocess.Popen([sys.argv[1], cli, "assistente", project],
                                         cwd=project, env=env, stdin=child, stdout=child, stderr=child)
        finally:
            os.close(child)

    def until(self, label):
        marker = label.rstrip().encode()
        end = time.monotonic() + (25 if WINDOWS else 10)
        while marker not in self.pending:
            if not select.select([self.stream], [], [], max(0, end-time.monotonic()))[0]:
                raise AssertionError("Terminal did not show " + label)
            try:
                chunk = self.proc.read(16384).encode() if WINDOWS else os.read(self.stream, 16384)
            except (EOFError, OSError):
                chunk = b""
            if not chunk:
                raise AssertionError("Terminal closed before " + label)
            self.pending += chunk
            if WINDOWS:
                # ConPTY uses VT cursor movements even for a monochrome child process.
                self.pending = re.sub(rb"\x1b\[[0-?]*[ -/]*[@-~]", b"", self.pending)
        output, _, self.pending = self.pending.partition(marker)
        return output.decode("utf-8")

    def send(self, key):
        if WINDOWS:
            self.proc.write(key)
        else:
            os.write(self.stream, key.encode())

    def finish(self):
        self.send("S")
        self.until("Enter cancela > ")
        self.send("\r")
        self.until("Escolha > ")
        self.send("S")
        self.until("Enter cancela > ")
        self.send("S")
        assert (self.proc.wait() if WINDOWS else self.proc.wait(timeout=6)) == 0

    def close(self):
        if WINDOWS:
            self.proc.close(force=True)
            return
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
        assert "Conexões e privacidade" in tty.until("Escolha > ")
        tty.send("K")
        privacy = tty.until("Enter volta > ")
        assert "Sem modelo" in privacy and "Codex" in privacy and "GitHub" in privacy
        assert "PRIVATE_FIXTURE" not in privacy
        tty.send("\r")
        tty.until("Escolha > ")
        tty.send("N")
        screen = tty.until("Enter volta > ")
        assert screen.count("1/4") == 1, "Project inspection was printed more than once"
        assert screen.count("2/4") == 1, "Document selection was printed more than once"
        assert "PRIVATE_FIXTURE" not in screen and "127.0.0.1" not in screen
        assert "Python" in screen and "RAG" in screen
        assert "Painel em segundo plano" in screen
        assert "Sem modelo" in screen and "Configure em K" in screen
        assert "CI a confirmar" in screen and "Sem publicação no GitHub" in screen
        assert "Hora      ID" not in screen
        for key, detail in [("E", "isolamento"), ("E", "CI a confirmar"),
                            ("2", "isolamento"), ("3", "to-tickets"), ("4", "PRIVACIDADE"),
                            ("1", "CI a confirmar")]:
            tty.send(key)
            inspected = tty.until("Enter volta > ")
            assert detail in inspected, inspected
            assert "PRIVATE_FIXTURE" not in inspected and "127.0.0.1" not in inspected
        tty.send("?")
        assert "AJUDA" in tty.until("Enter volta > ")
        tty.send("O")
        assert "OPÇÕES VISUAIS" in tty.until("Enter cancela > ")
        tty.send("\r")
        assert "AJUDA" in tty.until("Enter volta > ")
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
        tty.send("?")
        assert "AJUDA" in tty.until("Enter mantém o plano > ")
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


def document_review():
    # Alternate raw menu keys and line responses on a genuine terminal. No provider or project files.
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        fixture = root / "review.mjs"
        fixture.write_text(r"""
import assert from 'node:assert/strict'
import { revisaoHumana, autorizarEnvio } from './doctor/aprovacao-ui.mjs'
import { opcao } from './doctor/terminal.mjs'
import { hash } from './base.mjs'
const ui = revisaoHumana()
const markdown = '# Review fixture \nGiven SKU-123'
const draft = fase => ({fase,markdown,digest:hash(markdown),caminho:'.factory/review/' + fase + '.md'})
assert.equal(await opcao('MENU > '), 'N')
assert.equal(await autorizarEnvio('Local fixture'), true)
assert.equal(await ui.aprovar(draft('PRD')), true)
const response = await ui.entrevistar({pergunta:'Which API?',recomendacao:'v2',motivo:'Compatibility',numero:1})
assert.equal(response, '"Use API v2"')
assert.equal(await ui.aprovar(draft('SPEC')), false)
assert.equal(await ui.aprovar(draft('SPEC')), true)
assert.equal(await opcao('MENU > '), 'S')
console.log('VERIFIED')
""".replace("from './", "from '" + (CLI.parent / 'lib').as_uri() + '/'), encoding="utf-8")
        tty = Terminal(root, isolated_env(temp), fixture)
        try:
            tty.until("MENU > ")
            tty.send("N")
            assert "Local fixture" in tty.until("Cancelar > ")
            tty.send("G\r")
            assert "Given SKU-123" in tty.until("Digite PRD")
            tty.send("PRD\r")
            assert "Compatibility" in tty.until("Pausar > ")
            tty.send('"Use API v2"\r')
            assert "SHA-256" in tty.until("Digite SPEC")
            tty.send("\r")
            tty.until("Digite SPEC")
            tty.send("SPEC\r")
            tty.until("MENU > ")
            tty.send("S")
            tty.until("VERIFIED")
            # The last write can precede process exit. Let ConPTY release the directory before close().
            status = tty.proc.wait() if WINDOWS else tty.proc.wait(timeout=6)
            assert status == 0, f"Review fixture exited with status {status}"
        finally:
            tty.close()


if sys.argv[2:] == ["--document-review"]:
    document_review()
    sys.exit(0)


if len(sys.argv) == 3:
    project = Path(sys.argv[2]).resolve()
    paused_review(project, isolated_env(project.parent))
    sys.exit(0)


with tempfile.TemporaryDirectory() as temp:
    environment = isolated_env(temp)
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
        if not WINDOWS:  # Windows opens the native graphical folder picker.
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
