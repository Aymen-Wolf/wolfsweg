# -*- coding: utf-8 -*-
"""Wolfsweg – اختبار أصوات إضافي: نفس الجمل بأصوات أخرى في مجلد stimmtest2."""
import os, asyncio, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'stimmtest2')
DE = 'Guten Morgen. Ihren Pass, bitte. Warum sind Sie in Deutschland? Ich mache eine Ausbildung zum Pflegefachmann, in Ulm im Klinikum.'
AR = 'أقوم بتكوين كممرض في أولم. أهلاً بك في ألمانيا!'
V = [('10_Frau_Ava', 'en-US-AvaMultilingualNeural', DE), ('11_Frau_Emma', 'en-US-EmmaMultilingualNeural', DE), ('12_Frau_Vivienne', 'fr-FR-VivienneMultilingualNeural', DE),
     ('13_Frau_Ingrid_Oesterreich', 'de-AT-IngridNeural', DE), ('14_Frau_Leni_Schweiz', 'de-CH-LeniNeural', DE),
     ('15_Mann_Andrew', 'en-US-AndrewMultilingualNeural', DE), ('16_Mann_Brian', 'en-US-BrianMultilingualNeural', DE), ('17_Mann_Remy', 'fr-FR-RemyMultilingualNeural', DE),
     ('18_Mann_Jonas_Oesterreich', 'de-AT-JonasNeural', DE), ('19_Mann_Jan_Schweiz', 'de-CH-JanNeural', DE),
     ('20_Arabisch_Ismael_Dz', 'ar-DZ-IsmaelNeural', AR), ('21_Arabisch_Amina_Dz', 'ar-DZ-AminaNeural', AR), ('22_Arabisch_Shakir_Masr', 'ar-EG-ShakirNeural', AR),
     ('23_Arabisch_Jamal_Maghrib', 'ar-MA-JamalNeural', AR), ('24_Arabisch_Hamdan_Emirat', 'ar-AE-HamdanNeural', AR), ('25_Arabisch_Taim_Urdun', 'ar-JO-TaimNeural', AR),
     ('26_Arabisch_Laith_Syria', 'ar-SY-LaithNeural', AR), ('27_Arabisch_Fatima_Emirat', 'ar-AE-FatimaNeural', AR)]
async def main():
    import edge_tts
    os.makedirs(OUT, exist_ok=True)
    for name, voice, text in V:
        try:
            await edge_tts.Communicate(text, voice).save(os.path.join(OUT, name + '.mp3')); print('OK  ', name)
        except Exception as e:
            print('FEHLER', name, str(e)[:80])
    print('\n✅ جاهز. استمع وقل لي الأرقام التي أعجبتك.')
    try: subprocess.Popen(['explorer', OUT])
    except Exception: pass
asyncio.run(main())
