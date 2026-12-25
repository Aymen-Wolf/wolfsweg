# -*- coding: utf-8 -*-
"""Raeumt alte Audio-Dateien weg, die das Programm nicht mehr braucht (z. B. nach Text-Korrekturen).
Loescht NICHTS: verschiebt sie in den Ordner  Wolfsweg_alte_audios  neben dem App-Ordner.
Erst ausfuehren, wenn make_audio.py fertig ist.   Start:  python tools\\alte_audios_wegraeumen.py"""
import os, sys, shutil, importlib.util
HIER = os.path.dirname(os.path.abspath(__file__)); APP = os.path.dirname(HIER)
spec = importlib.util.spec_from_file_location('ma', os.path.join(HIER, 'make_audio.py')); m = importlib.util.module_from_spec(spec); sys.argv = ['x']; spec.loader.exec_module(m)
brauch = {m.fnv(l + '|' + v + '|' + t) + '.mp3' for l, v, t in m.collect('all')}
A = os.path.join(APP, 'audio'); Z = os.path.join(os.path.dirname(APP), 'Wolfsweg_alte_audios'); os.makedirs(Z, exist_ok=True)
alt = [f for f in os.listdir(A) if f.endswith('.mp3') and f not in brauch]
fehlt = [f for f in brauch if not os.path.exists(os.path.join(A, f))]
if fehlt: print('Achtung: noch', len(fehlt), 'Audios fehlen. Erst make_audio.py fertig laufen lassen.'); sys.exit(1)
for f in alt: shutil.move(os.path.join(A, f), os.path.join(Z, f))
print('Verschoben:', len(alt), 'alte Dateien ->', Z, '| behalten:', len(brauch))
