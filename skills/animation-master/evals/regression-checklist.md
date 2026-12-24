# Antes de publicar una versión

- [ ] `python scripts/validate_skill.py` termina con código 0.
- [ ] `quick_validate.py` de skill-creator, si está disponible, acepta la skill.
- [ ] `SKILL.md` sigue por debajo de 5.000 tokens aproximados y la descripción por debajo de 1.024 caracteres.
- [ ] Cada ejemplo pasa `motion_probe.mjs qa` y se ha vuelto a mirar la tira de los que han cambiado.
- [ ] `examples/react` compila en una carpeta temporal.
- [ ] Los fixtures siguen fallando como dice `expected-behaviors.md`.
- [ ] Se han repetido los casos relacionados con lo que ha cambiado, y dos que ya pasaban.
- [ ] Las consultas de activación no han empeorado.
- [ ] Los datos con fecha de caducidad (soporte de navegadores, versiones, licencias) se han vuelto a consultar si tienen más de seis meses.
- [ ] No hay rutas personales, credenciales ni `node_modules`.
- [ ] `CHANGELOG.md` y `metadata.version` coinciden.
- [ ] La copia instalada y la publicada son la misma.
