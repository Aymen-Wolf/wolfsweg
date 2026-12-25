# -*- coding: utf-8 -*-
"""Wolfsweg – مقارنة الأصوات: يصنع نفس الجمل بعدة أصوات في مجلد stimmtest ثم يفتحه."""
import os, asyncio, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'stimmtest')
DE = 'Guten Morgen. Ihren Pass, bitte. Warum sind Sie in Deutschland? Ich mache eine Ausbildung zum Pflegefachmann, in Ulm im Klinikum.'
AR = 'أقوم بتكوين كممرض في أولم. أهلاً بك في ألمانيا!'
V = [('1_Frau_Katja_alt', 'de-DE-KatjaNeural', DE), ('2_Frau_Seraphina_neu', 'de-DE-SeraphinaMultilingualNeural', DE), ('3_Frau_Amala', 'de-DE-AmalaNeural', DE),
     ('4_Mann_Conrad_alt', 'de-DE-ConradNeural', DE), ('5_Mann_Florian_neu', 'de-DE-FlorianMultilingualNeural', DE), ('6_Mann_Killian', 'de-DE-KillianNeural', DE),
     ('7_Arabisch_Zariyah_alt', 'ar-SA-ZariyahNeural', AR), ('8_Arabisch_Hamed', 'ar-SA-HamedNeural', AR), ('9_Arabisch_Salma_Masr', 'ar-EG-SalmaNeural', AR)]
async def main():
    import edge_tts
    os.makedirs(OUT, exist_ok=True)
    for name, voice, text in V:
        try:
            await edge_tts.Communicate(text, voice).save(os.path.join(OUT, name + '.mp3')); print('OK  ', name)
        except Exception as e:
            print('FEHLER', name, str(e)[:80])
    print('\n✅ جاهز. استمع للملفات في المجلد الذي فُتح الآن، وقل لي أرقام الأصوات التي أعجبتك.')
    try: subprocess.Popen(['explorer', OUT])
    except Exception: pass
asyncio.run(main())
