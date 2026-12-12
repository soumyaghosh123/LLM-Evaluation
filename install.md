# Start a new DeepEval project from scratch

```sh
uv init --bare --no-workspace --python 3.12
uv python pin 3.12
uv venv --python 3.12
uv add "deepeval==4.3.7"
```

## Activate the project environment

```powershell
.\.venv\Scripts\Activate.ps1
```

Verify the environment and DeepEval installation:

```powershell
python --version
python -c "import deepeval; print(getattr(deepeval, '__version__', 'installed'))"
```
