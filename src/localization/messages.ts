import type {LanguageId} from './languages';
import type {Difficulty} from '../puzzles';

const en={
 language:'Language',subtitle:'Decode the quotation, one letter at a time.',daily:'Daily puzzle',start:'Start puzzle',clear:'Clear',undo:'Undo',redo:'Redo',reset:'Reset',statistics:'Statistics',tracker:'Substitution tracker',analysis:'Letter analysis',ready:"Ready for today's challenge?",startDescription:'The quotation and any hints will appear when you start.',instructions:'Select a letter and enter your guess. Matching letters update together, and the next blank letter is selected automatically.',help:'How to Play',difficulty:'Difficulty',timer:'Active solving time',quotation:'Encrypted quotation',keyboard:'On-screen keyboard',enter:'Enter ',encrypted:'Encrypted ',guess:', guess ',blank:'blank',hint:', hint',trackerLetter:'Tracker ',preview:'Development preview — test quotation only',incorrect:'All letters entered. Some substitutions are still incorrect.',selected:'Selected encrypted letter ',select:'Select a letter to begin.',
 levels:{easy:'easy',medium:'medium',hard:'hard'},
 difficultyDescriptions:{easy:'One solved letter, letter frequency analysis, common English patterns, and contextual help.',medium:'One solved letter to help you get started.',hard:'No hints. Just you and the encrypted quotation.'}
};
type Messages=Omit<typeof en,'levels'|'difficultyDescriptions'>&{levels:Record<Difficulty,string>;difficultyDescriptions:Record<Difficulty,string>};
const pl:Messages={
 language:'Język',subtitle:'Odszyfruj cytat, litera po literze.',daily:'Zagadka dnia',start:'Rozpocznij zagadkę',clear:'Wyczyść',undo:'Cofnij',redo:'Ponów',reset:'Resetuj',statistics:'Statystyki',tracker:'Tabela podstawień',analysis:'Analiza liter',ready:'Gotowy na dzisiejsze wyzwanie?',startDescription:'Cytat i wskazówki pojawią się po rozpoczęciu.',instructions:'Wybierz literę i wpisz odpowiedź. Takie same litery zmienią się jednocześnie, a kursor przejdzie do następnego pustego pola.',help:'Jak grać',difficulty:'Poziom trudności',timer:'Czas rozwiązywania',quotation:'Zaszyfrowany cytat',keyboard:'Klawiatura ekranowa',enter:'Wpisz ',encrypted:'Zaszyfrowana litera ',guess:', odpowiedź ',blank:'pusta',hint:', wskazówka',trackerLetter:'Podstawienie ',preview:'Wersja deweloperska — wyłącznie cytat testowy',incorrect:'Wszystkie litery wpisane. Niektóre podstawienia są niepoprawne.',selected:'Wybrana zaszyfrowana litera ',select:'Wybierz literę, aby rozpocząć.',
 levels:{easy:'łatwy',medium:'średni',hard:'trudny'},
 difficultyDescriptions:{easy:'Jedna odsłonięta litera, analiza częstotliwości, typowe polskie wzorce i wskazówki kontekstowe.',medium:'Jedna odsłonięta litera na początek.',hard:'Bez wskazówek. Tylko Ty i zaszyfrowany cytat.'}
};
// Draft Polish copy; fluent review is required before production enablement.
export const messages:Readonly<Record<LanguageId,Messages>>={en,pl};
