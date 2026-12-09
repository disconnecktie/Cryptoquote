import type {LanguageId} from './languages';
import type {Difficulty} from '../puzzles/daily';
const en={
 eyebrow:'TELARYN  /  DAILY PUZZLES',tiles:'SOLVED',state:'CHALLENGE COMPLETED',difficulty:'DIFFICULTY',solveTime:'SOLVE TIME',unknownTime:'Not recorded',challenge:'Think you can beat me?',daily:'A new challenge every day.',
 levels:{easy:'EASY',medium:'MEDIUM',hard:'HARD'},
 shareResult:'Share result',title:'Share your achievement',close:'Close share preview',intro:'Choose a format, then share or save your spoiler-free card.',format:'Image format',story:'Story · 9:16',feed:'Feed · 4:5',preview:'Cryptoquote achievement card preview',preparing:'Preparing image…',share:'Share image',download:'Download PNG',renderError:'Could not create image. Close the preview and try again.',shareError:'Image sharing unavailable. Download the PNG instead.',note:"For Instagram, choose it in your device's share menu if available, or upload the saved PNG. The printed URL is not a clickable link inside the image."
};
type Copy=Omit<typeof en,'levels'>&{levels:Record<Difficulty,string>};
const pl:Copy={
 eyebrow:'TELARYN  /  ZAGADKI DNIA',tiles:'SUKCES',state:'ZAGADKA ROZWIĄZANA',difficulty:'POZIOM TRUDNOŚCI',solveTime:'CZAS ROZWIĄZYWANIA',unknownTime:'Brak pomiaru',challenge:'Pobijesz mój wynik?',daily:'Codziennie nowe wyzwanie.',
 levels:{easy:'ŁATWY',medium:'ŚREDNI',hard:'TRUDNY'},
 shareResult:'Udostępnij wynik',title:'Udostępnij swoje osiągnięcie',close:'Zamknij podgląd',intro:'Wybierz format, a następnie udostępnij lub zapisz kartę bez zdradzania rozwiązania.',format:'Format obrazu',story:'Relacja · 9:16',feed:'Post · 4:5',preview:'Podgląd karty osiągnięcia Cryptoquote',preparing:'Przygotowywanie obrazu…',share:'Udostępnij obraz',download:'Pobierz PNG',renderError:'Nie udało się utworzyć obrazu. Zamknij podgląd i spróbuj ponownie.',shareError:'Udostępnianie obrazu jest niedostępne. Pobierz plik PNG.',note:'Aby udostępnić na Instagramie, wybierz tę aplikację w menu udostępniania urządzenia, jeśli jest dostępna, lub prześlij zapisany plik PNG. Adres na obrazie nie jest aktywnym odnośnikiem.'
};
export const shareCopy:Readonly<Record<LanguageId,Copy>>={en,pl};
export function streakLabel(streak:number,language:LanguageId):string{
 if(streak<=0)return '';
 if(language==='en')return streak+' DAY STREAK';
 return 'SERIA: '+streak+(streak===1?' DZIEŃ':' DNI');
}
