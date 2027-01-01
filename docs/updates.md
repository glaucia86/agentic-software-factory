# Factory updates

**English** · [Português do Brasil](atualizacoes.md) · [Home](../README.md) · [Releases](https://github.com/glaucia86/agentic-software-factory/releases)

The original 0.4.0 installation ZIP contains the runtime, an offline demo and the private update launcher. Its runtime manifest matches the original 0.4.0 distribution. The portable development preview has its own [startup instructions](operations.md#open-the-cli).

The installed shortcut checks for a runtime update when opened. It leaves active sessions, project selection and task permissions alone. Incompatible launcher changes require explicit migration.

## Moving from the old Windows launcher

The original launcher expects a private repository. It cannot fetch updates from the public repository. Wait until **0.5.0 is published as a signed stable release**. Verify the release and source tag, close Factory and run `Instalar.cmd` from that fully extracted stable source once. This updates the GitHub launcher and preserves the configured publisher and disabled or custom channels. Check the channel status and verify the public key independently before accepting updates. Test candidates separately with the portable ZIP. The installer backs up the recognized original launcher as `github-040.cjs` and stops if it encounters a customized copy.

## Windows entry points

| File | Purpose |
| --- | --- |
| `Instalar.cmd` | Install once from a fully extracted folder |
| **Agentic Factory** | Start menu and Desktop shortcuts starting in 0.4.1 |
| `Agentic Factory.cmd` | Check GitHub, validate the update and open Doctor |
| `Factory Doctor.cmd` | Use the earlier local or HTTPS channel without a direct GitHub query |
| `Atualizacoes.cmd` | Inspect the origin and public key, disable or re-enable updates, or roll back |

The permanent launchers live in `%USERPROFILE%\.agentic-factory\app`. Starting in 0.4.1, installation or the first interactive launch after an update locates the user's Windows folders. The shortcut points to the permanent launcher. Its icon stays in the profile, outside projects.

After confirming the shortcut, the installer can archive an identical Desktop batch launcher in `app\atalho-anterior-*`. It preserves custom files. If Windows prevents shortcut creation, use the profile's `Agentic Factory.cmd` to keep the GitHub check.

## Inspect or check for updates

In PowerShell, `--canal status` only reads local configuration. Running `--verificar` queries the channel and can install a newer runtime without opening a project.

```powershell
$channel = Join-Path $HOME '.agentic-factory\app\github.cjs'
node $channel --canal status
node $channel --verificar
```

| Reported value | Meaning |
| --- | --- |
| `ATUAL` | The release is at or below the highest accepted version, even after a rollback |
| `PRONTA` | A signed package is ready for self-tests. Check the version at the end |
| `LOCAL` | Another origin is selected, the query is disabled or the older runtime lacks a channel interface |
| `consulta adiada` | Check `gh auth status`, repository access and the publisher signature |
| `AUTOTESTE` | The candidate failed to start. The previous version remains installed |

A previously downloaded package can be validated offline. To skip channel checks for this launch, use `node $channel --offline`.

## Delivery

1. The [launcher](../canal/github.cjs) checks the public repository's name, visibility, ID and owner ID using GitHub CLI. It queries the latest stable release without downloading a development branch.
2. For a newer `vX.Y.Z` tag it expects exactly one `factory-release.json` attachment up to 8 MiB. It checks the size, advertised digest when present, Ed25519 signature, manifest, file hashes and version using the trusted public key in the profile.
3. Under the local application lock it rechecks the version and channel before placing the package in the dedicated folder.
4. The [runtime client](../motor/lib/distribuicao/cliente.mjs) verifies the signature again, stages the candidate and tests the version, Doctor and dashboard. It rechecks under lock before changing the active reference.

Recipients use existing read access through GitHub CLI. Keep tokens, private keys, local profiles and project state out of the repository.

## Other computers and rollback

First installation creates a local publisher key. The publisher machine retains its private key in `%USERPROFILE%\.agentic-factory\editor\assinatura.pem`. Keep a protected backup outside Git. The installer reuses existing settings. Publication requires a separate decision.

On another computer, verify the **public** key with the publisher using the value shown by `--canal status` on the publishing computer. Each independent installation has its own key. Register the publisher's public key once on receiving machines. The private key stays with the publisher.

```powershell
$channel = Join-Path $HOME '.agentic-factory\app\github.cjs'
$folder = Join-Path $HOME '.agentic-factory\github\1518911089'
$publicKey = Read-Host 'Verified Ed25519 public key from the publisher'
node $channel --canal usar $folder $publicKey
```

A fresh installation creates the folder. Check existing custom origins, pending local deliveries and disabled channels before migrating. For an intentional switch, create the folder if missing and confirm it is empty. The `usar` command activates the selected channel.

To roll back, open `Atualizacoes.cmd`, choose **V** and confirm, or use `node $channel --voltar`. The restored version applies to future launches. The version ceiling prevents the same update from returning automatically. The client log is in `%USERPROFILE%\.agentic-factory\app\atualizacoes.jsonl`.

## Publisher checklist

After the initial `v0.4.0` ZIP, automatic delivery requires a signed package. Commits, pull requests and source archives alone do not update installations.

Work on a development branch of the Factory clone. Review the code, update both package versions and runtime references, and check the CLI version. The generator only includes tracked runtime paths. Stage the intended runtime files before generating the manifest. Run `npm run preparar`, inspect `motor/arquivos.json` and `canal/pacote.json`, run `npm test` and inspect the staged diff. The generator protects the original 0.4.0 runtime. Full testing requires Git, Node.js and Python, with Linux for some simulations.

Publication is a separate maintainer operation following approval and integration. On the publishing computer the approved branch must be clean and synchronized. Confirm the manifest with `node canal/preparar.mjs --conferir`. The [publisher](../canal/publicar.mjs) requires write access, matching local and remote revisions, a higher release version and an unused tag. It signs and verifies locally, publishes the release and checks the attachment. Inspect tags and existing releases before retrying an interrupted publication. On a compatible launcher with GitHub updates enabled, recipients with the verified public key receive the update on their next online launch.
