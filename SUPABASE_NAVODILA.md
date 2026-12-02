# Kako povežeš Gradnjo z oblakom

Aplikacija že dela brez tega. Vse, kar vpišeš, ostane v telefonu. Oblak dodaš šele, ko imaš spodnje podatke. Ničesar ti ni treba programirati. Na telefonu gre, na računalniku je lažje, ker več kopiraš.

Ko končaš, mi pošlji samo dve stvari: naslov projekta in javni ključ. Skrivnega ključa ne pošiljaj.

## 1. Naredi brezplačen projekt

1. Odpri [supabase.com](https://supabase.com) in se prijavi z Google računom. Če te vpraša za organizacijo, pusti privzeto.
2. Pritisni **New project**.
3. Ime naj bo `Gradnja`. Geslo baze si shrani v zapiske. Regija naj bo **Central Europe (Frankfurt)**, da je blizu.
4. Pritisni **Create new project** in počakaj, da se vrtinčenje konča. To traja kakšno minuto.

## 2. Zaženi tabele

1. V levem meniju odpri **SQL Editor**.
2. Pritisni **New query**.
3. Odpri datoteko `supabase/schema.sql` v tem projektu na GitHubu (na telefonu: github.com/AleeX9311/Ponudbe, mapa supabase, datoteka schema.sql). Označi celotno besedilo in ga kopiraj.
4. Prilepi ga v prazno okno in pritisni **Run**.
5. Spodaj mora pisati **Success**. Če piše napaka, mi pošlji sliko besedila.

S tem dobiš tabele za projekt, faze, račune, ponudbe, dokumente, stike, dnevnik, načrt in datoteke. Vsak vidi samo svoje vrstice. Datoteke gredo v zaseben prostor `gradnja-files`. Če si SQL že pognal pred načrtom, ga poženi še enkrat: ukazi so varni in dodajo manjkajočo tabelo `plans`.

## 3. Dovoli prijavo z Google

To sta dva kratka opravka: en v Supabase in en pri Google.

1. V Supabase odpri **Authentication**, potem **Sign In / Providers**.
2. Odpri **Google** in vklopi **Enable Sign in with Google**. Še ne shrani. Na strani je napisana povezava, ki se konča z `/auth/v1/callback`. Kopiraj jo. Izgleda tako: `https://nekaj.supabase.co/auth/v1/callback`.
3. Odpri [console.cloud.google.com](https://console.cloud.google.com). Če te vpraša, sprejmi pogoje in naredi projekt, ime je lahko `Gradnja`.
4. Levo odpri **APIs & Services**, potem **OAuth consent screen**. User type naj bo **External**. Ime aplikacije `Gradnja`. Svoj e-poštni naslov vpiši kot support email in kot test user. Shrani.
5. Odpri **Credentials**, **Create credentials**, **OAuth client ID**. Vrsta je **Web application**.
6. Pri **Authorized redirect URIs** pritisni **Add URI** in prilepi povezavo iz 2. točke, tisto s `/auth/v1/callback`. To ni naslov aplikacije.
7. Shrani. Google ti pokaže **Client ID** in **Client secret**. Oba kopiraj.
8. Vrni se v Supabase, v Google ponudnika, prilepi Client ID in Client secret in pritisni **Save**.

## 4. Dovoli vrnitev v aplikacijo

1. V Supabase odpri **Authentication**, potem **URL Configuration**.
2. Pri **Site URL** prilepi točno to:

`https://aleex9311.github.io/Ponudbe/gradnja/`

3. Pri **Redirect URLs** pritisni **Add URL** in prilepi isto povezavo. Shrani.

E-poštna povezava (magic link) dela že s tem korakom. Google dela, ko je narejen tudi korak 3.

## 5. Pošlji mi naslov in javni ključ

1. Odpri **Project Settings** (zobnik), potem **API**.
2. Kopiraj **Project URL**. Začne se s `https://` in konča s `.supabase.co`.
3. Kopiraj **anon public** ključ. Dolg je in se običajno začne z `eyJ`.
4. Pošlji mi obe vrstici.

Ne pošiljaj ključa, ki piše **service_role**. Tisti odpre vse podatke mimo zaščite.

Ko ju vpišem v aplikacijo, se na telefonu pojavi prijava. Ob prvi prijavi se to, kar je že v telefonu, samo naloži v oblak. Če nisi na zvezi, aplikacija še vedno dela in piše **Brez povezave**. Ko si spet na zvezi, piše **Shranjeno v oblak**.
