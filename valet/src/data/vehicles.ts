/**
 * UK vehicle list: make -> "Model:startYear-endYear" entries (end blank = still on sale).
 * Covers mainstream, premium, performance, classic and discontinued models sold in the UK.
 * Customers can always use "Can't find your car?" for anything missing.
 */
const RAW: Record<string, string> = {
  "Abarth": "124 Spider:2016-2019;500:2008-2024;500e:2023-;595:2012-2024;600e:2024-;695:2012-2024;Punto Evo:2010-2015;Grande Punto:2007-2010",
  "AC": "Ace:1993-2000;Aceca:1998-2000;Cobra:1962-;428:1965-1973;3000ME:1979-1984",
  "Alfa Romeo": "4C:2013-2020;8C Competizione:2007-2010;33:1983-1995;75:1985-1992;145:1994-2001;146:1995-2001;147:2000-2010;155:1992-1998;156:1997-2007;159:2005-2011;164:1987-1998;166:1998-2007;Brera:2005-2010;Giulia:2016-;Giulietta:2010-2020;GT:2003-2010;GTV:1995-2005;Junior:2024-;MiTo:2008-2018;Spider:1966-2010;Stelvio:2017-;Tonale:2022-",
  "Alpine": "A110:2017-;A290:2024-;A390:2025-;GTA:1985-1991;A610:1991-1995",
  "Aston Martin": "Cygnet:2011-2013;DB5:1963-1965;DB7:1994-2004;DB9:2004-2016;DB11:2016-2023;DB12:2023-;DBS:2007-2012;DBS Superleggera:2018-2024;DBX:2020-;Rapide:2010-2020;Vanquish:2001-;Vantage:2005-;Virage:1989-2000;Lagonda:1976-1990;Valhalla:2024-",
  "Audi": "80:1986-1996;90:1987-1991;100:1982-1994;A1:2010-2025;A2:2000-2005;A3:1996-;A4:1994-2024;A4 Allroad:2009-2024;A5:2007-;A6:1994-;A6 Allroad:2000-;A6 e-tron:2024-;A7:2010-;A8:1994-;Cabriolet:1991-2000;Coupe:1988-1996;e-tron:2019-2022;e-tron GT:2021-;Q2:2016-;Q3:2011-;Q4 e-tron:2021-;Q5:2008-;Q6 e-tron:2024-;Q7:2005-;Q8:2018-;Q8 e-tron:2023-2025;Quattro:1980-1991;R8:2007-2024;RS2:1994-1995;RS3:2011-;RS4:1999-;RS5:2010-;RS6:2002-;RS7:2013-;RS Q3:2013-;RS Q8:2019-;S1:2014-2018;S2:1991-1995;S3:1999-;S4:1991-;S5:2007-;S6:1994-;S7:2012-;S8:1996-;SQ2:2018-;SQ5:2013-;SQ7:2016-;SQ8:2019-;TT:1998-2023;TT RS:2009-2023;TTS:2008-2023",
  "Austin": "1100:1963-1974;1300:1967-1974;A35:1956-1959;A40:1958-1967;Allegro:1973-1982;Ambassador:1982-1984;Maestro:1983-1994;Maxi:1969-1981;Metro:1980-1990;Mini:1959-1969;Montego:1984-1994;Princess:1975-1981;Healey 3000:1959-1967;Healey Sprite:1958-1971",
  "Bentley": "Arnage:1998-2009;Azure:1995-2009;Bentayga:2015-;Brooklands:1992-2011;Continental Flying Spur:2005-2013;Continental GT:2003-;Continental GTC:2006-;Flying Spur:2013-;Mulsanne:1980-2020;Turbo R:1985-1998",
  "BMW": "1 Series:2004-;1 Series M Coupe:2011-2012;2 Series Active Tourer:2014-;2 Series Coupe:2014-;2 Series Convertible:2015-2021;2 Series Gran Coupe:2020-;2 Series Gran Tourer:2015-2022;3 Series:1975-;3 Series Gran Turismo:2013-2020;4 Series Coupe:2013-;4 Series Convertible:2014-;4 Series Gran Coupe:2014-;5 Series:1972-;5 Series Gran Turismo:2009-2017;6 Series:1976-2018;6 Series Gran Turismo:2017-2023;7 Series:1977-;8 Series:1990-;i3:2013-2022;i4:2021-;i5:2023-;i7:2022-;i8:2014-2020;iX:2021-;iX1:2022-;iX2:2024-;iX3:2020-;M2:2016-;M3:1986-;M4:2014-;M5:1985-;M6:2005-2018;M8:2019-;X1:2009-;X2:2018-;X3:2003-;X3 M:2019-;X4:2014-;X4 M:2019-;X5:1999-;X5 M:2009-;X6:2008-;X6 M:2009-;X7:2019-;XM:2023-;Z1:1989-1991;Z3:1995-2002;Z4:2002-;Z8:2000-2003",
  "BYD": "Atto 2:2025-;Atto 3:2022-;Dolphin:2023-;Dolphin Surf:2025-;Seal:2023-;Seal U:2024-;Seal U DM-i:2024-;Sealion 7:2025-;Tang:2023-",
  "Cadillac": "BLS:2006-2010;CTS:2003-2014;Escalade:1999-;Lyriq:2024-;SRX:2004-2016;STS:2005-2011",
  "Caterham": "Seven:1973-;21:1994-1999;CSR:2005-2014",
  "Chevrolet": "Aveo:2006-2015;Camaro:1967-2024;Captiva:2006-2015;Corvette:1953-;Cruze:2009-2015;Kalos:2005-2008;Lacetti:2004-2010;Matiz:2005-2010;Orlando:2011-2015;Spark:2010-2015;Trax:2013-2015;Volt:2012-2014",
  "Chrysler": "300C:2004-2012;Crossfire:2003-2008;Grand Voyager:2000-2016;Neon:1994-2005;PT Cruiser:2000-2010;Sebring:2001-2010;Voyager:1988-2008;Ypsilon:2011-2015;Delta:2011-2014",
  "Citroen": "2CV:1948-1990;AX:1986-1998;Ami:2020-;Berlingo:1996-;BX:1982-1994;C-Crosser:2007-2012;C-Zero:2010-2020;C1:2005-2022;C2:2003-2009;C3:2002-;C3 Aircross:2017-;C3 Picasso:2009-2017;C4:2004-;C4 Cactus:2014-2020;C4 Picasso:2006-2018;C4 SpaceTourer:2018-2022;C4 X:2023-;C5:2001-2017;C5 Aircross:2018-;C5 X:2022-;C6:2005-2012;C8:2002-2014;CX:1974-1991;DS3:2010-2015;DS4:2011-2015;DS5:2011-2015;Dispatch:1996-;Grand C4 Picasso:2006-2018;Nemo:2008-2017;Relay:1994-;Saxo:1996-2004;SpaceTourer:2016-;Xantia:1993-2002;XM:1989-2000;Xsara:1997-2006;Xsara Picasso:1999-2010;ZX:1991-1998;e-C3:2024-;e-C4:2020-",
  "Cupra": "Ateca:2018-;Born:2021-;Formentor:2020-;Leon:2020-;Tavascan:2024-;Terramar:2024-",
  "Dacia": "Bigster:2025-;Duster:2012-;Jogger:2022-;Logan:2013-2020;Logan MCV:2013-2020;Sandero:2013-;Sandero Stepway:2013-;Spring:2024-",
  "Daewoo": "Kalos:2003-2005;Lanos:1997-2002;Leganza:1997-2002;Matiz:1998-2005;Nexia:1995-1997;Nubira:1997-2003;Tacuma:2000-2004",
  "Daihatsu": "Charade:1993-2013;Copen:2003-2012;Cuore:1995-2010;Fourtrak:1984-2002;Materia:2006-2012;Sirion:1998-2013;Terios:1997-2013;YRV:2001-2005",
  "Daimler": "Double Six:1972-1992;Sovereign:1969-1997;Super V8:1997-2009;V8:1997-2003",
  "DeLorean": "DMC-12:1981-1983",
  "Dodge": "Avenger:2007-2010;Caliber:2006-2011;Challenger:2008-2023;Charger:2006-;Journey:2008-2011;Nitro:2007-2011;Ram:1994-;Viper:1992-2017",
  "DS": "DS 3:2016-;DS 3 Crossback:2019-2022;DS 4:2015-;DS 5:2015-2018;DS 7:2018-;DS 9:2021-",
  "Ferrari": "296 GTB:2022-;308:1975-1985;328:1985-1989;348:1989-1995;355:1994-1999;360:1999-2005;430:2004-2009;456:1992-2003;458:2009-2015;488:2015-2019;550 Maranello:1996-2002;575M:2002-2006;599:2006-2012;612 Scaglietti:2004-2011;812:2017-2024;California:2008-2017;F12:2012-2017;F40:1987-1992;F8:2019-2023;FF:2011-2016;GTC4Lusso:2016-2020;Portofino:2017-2023;Purosangue:2023-;Roma:2020-;SF90:2019-;Testarossa:1984-1996;12Cilindri:2024-",
  "Fiat": "124 Spider:2016-2019;500:2007-;500C:2009-;500e:2020-;500L:2012-2022;500X:2015-;600:2023-;Barchetta:1995-2005;Brava:1995-2001;Bravo:1995-2014;Cinquecento:1991-1998;Coupe:1993-2000;Croma:2005-2011;Doblo:2001-;Ducato:1981-;Fiorino:2008-;Grande Punto:2006-2009;Grande Panda:2025-;Idea:2003-2012;Multipla:1998-2010;Panda:1980-;Punto:1993-2018;Punto Evo:2009-2012;Qubo:2008-2019;Scudo:1996-;Sedici:2006-2014;Seicento:1998-2010;Stilo:2001-2008;Tipo:1988-;Uno:1983-1995",
  "Ford": "B-Max:2012-2017;Bronco:2021-;C-Max:2003-2019;Capri:1969-1986;Capri (Electric):2024-;Cortina:1962-1982;Cougar:1998-2002;EcoSport:2014-2022;Edge:2016-2019;Escort:1968-2000;Explorer:2019-;Explorer (Electric):2024-;Fiesta:1976-2023;Focus:1998-2025;Focus RS:2002-2018;Focus ST:2005-2025;Fusion:2002-2012;Galaxy:1995-2023;Granada:1972-1994;GT:2005-2022;Grand C-Max:2010-2019;Ka:1996-2016;Ka+:2016-2019;Kuga:2008-;Mondeo:1993-2022;Mustang:1964-;Mustang Mach-E:2021-;Orion:1983-1993;Probe:1993-1997;Puma:1997-;Puma Gen-E:2025-;Ranger:1999-;S-Max:2006-2023;Scorpio:1985-1998;Sierra:1982-1993;Streetka:2003-2005;Tourneo Connect:2002-;Tourneo Courier:2014-;Tourneo Custom:2012-;Transit:1965-;Transit Connect:2002-;Transit Courier:2014-;Transit Custom:2012-",
  "Genesis": "Electrified G80:2022-;Electrified GV70:2022-;G70:2021-;G80:2021-;GV60:2022-;GV70:2021-;GV80:2021-",
  "Honda": "Accord:1976-2015;Civic:1972-;Civic Type R:1997-;Concerto:1989-1995;CR-V:1995-;CR-Z:2010-2016;e:2020-2024;e:Ny1:2023-;FR-V:2004-2009;HR-V:1999-;Insight:1999-2014;Integra:1985-2001;Jazz:2002-;Legend:1986-2012;NSX:1990-2022;Prelude:1978-2001;S2000:1999-2009;Shuttle:1995-2000;Stream:2001-2006;ZR-V:2023-",
  "Hyundai": "Accent:1994-2005;Amica:1999-2008;Bayon:2021-;Coupe:1996-2009;Getz:2002-2009;i10:2008-;i20:2008-;i20 N:2021-2024;i30:2007-;i30 N:2017-;i40:2011-2019;i800:2008-2020;Inster:2024-;Ioniq:2016-2022;Ioniq 5:2021-;Ioniq 5 N:2024-;Ioniq 6:2022-;Ix20:2010-2019;Ix35:2010-2015;Kona:2017-;Matrix:2001-2010;Santa Fe:2001-;Sonata:1989-2010;Terracan:2002-2006;Trajet:2000-2008;Tucson:2004-;Veloster:2012-2015",
  "Ineos": "Grenadier:2022-;Quartermaster:2024-",
  "Infiniti": "EX:2008-2013;FX:2008-2013;G:2008-2013;M:2010-2013;Q30:2015-2019;Q50:2013-2019;Q60:2016-2019;Q70:2013-2017;QX30:2016-2019;QX70:2013-2017",
  "Isuzu": "D-Max:2012-;Rodeo:2003-2012;Trooper:1981-2005",
  "Jaguar": "E-Pace:2017-2024;E-Type:1961-1975;F-Pace:2016-2025;F-Type:2013-2024;I-Pace:2018-2024;S-Type:1999-2008;Sovereign:1969-1997;X-Type:2001-2009;XE:2015-2024;XF:2008-2024;XJ:1968-2019;XJ-S:1975-1996;XJ6:1968-1997;XJ8:1997-2003;XK:2006-2014;XK8:1996-2006;XKR:1998-2014",
  "Jeep": "Avenger:2023-;Cherokee:1984-2019;Commander:2006-2010;Compass:2007-;Gladiator:2021-;Grand Cherokee:1993-;Patriot:2007-2011;Renegade:2014-;Wrangler:1987-",
  "Kia": "Carens:2000-2018;Ceed:2007-;Cerato:2004-2009;EV3:2024-;EV6:2021-;EV9:2023-;Magentis:2001-2010;Niro:2016-;Optima:2012-2020;Picanto:2004-;Pride:1990-2000;ProCeed:2008-;Rio:2000-2023;Sedona:1999-2006;Sorento:2002-;Soul:2009-2021;Sportage:1994-;Stinger:2017-2022;Stonic:2017-;Venga:2010-2019;XCeed:2019-;PV5:2025-",
  "Lamborghini": "Aventador:2011-2022;Countach:1974-1990;Diablo:1990-2001;Gallardo:2003-2013;Huracan:2014-2024;Murcielago:2001-2010;Revuelto:2023-;Temerario:2024-;Urus:2018-",
  "Lancia": "Delta:1979-2014;Thema:1984-1994;Y10:1985-1995;Ypsilon:1995-;Beta:1972-1984",
  "Land Rover": "Defender:1983-;Discovery:1989-;Discovery Sport:2014-;Freelander:1997-2014;Range Rover:1970-;Range Rover Evoque:2011-;Range Rover Sport:2005-;Range Rover Velar:2017-;Series I:1948-1958;Series II:1958-1971;Series III:1971-1985",
  "LEVC": "TX:2018-;TX4:2007-2017",
  "Lexus": "CT:2011-2022;ES:2019-;GS:1993-2018;IS:1999-2023;LBX:2024-;LC:2017-;LS:1990-2024;LM:2024-;NX:2014-;RC:2014-2024;RC F:2015-2024;RX:1998-;RZ:2023-;SC:1991-2010;UX:2019-",
  "Lotus": "Eclat:1975-1982;Elan:1962-1995;Eletre:2023-;Elise:1996-2021;Emeya:2024-;Emira:2022-;Esprit:1976-2004;Europa:1966-2010;Evora:2009-2021;Exige:2000-2021",
  "Maserati": "3200 GT:1998-2002;4200 GT:2002-2007;Coupe:2002-2007;Ghibli:2013-2024;GranCabrio:2010-;GranTurismo:2007-;Grecale:2022-;Levante:2016-2024;MC20:2021-;Quattroporte:1963-2024;Spyder:2001-2007",
  "Mazda": "2:2003-;2 Hybrid:2022-;3:2003-;323:1977-2003;5:2005-2015;6:2002-2023;6e:2025-;626:1979-2002;CX-3:2015-2021;CX-30:2019-;CX-5:2012-;CX-60:2022-;CX-7:2007-2012;CX-80:2024-;Demio:1998-2003;MPV:1999-2005;MX-3:1991-1998;MX-30:2020-;MX-5:1989-;MX-6:1992-1997;Premacy:1999-2005;RX-7:1978-2002;RX-8:2003-2012;Tribute:2001-2008;Xedos 6:1992-1999;Xedos 9:1993-2002",
  "McLaren": "540C:2015-2021;570GT:2016-2021;570S:2015-2021;600LT:2018-2020;620R:2020-2021;650S:2014-2017;675LT:2015-2017;720S:2017-2023;750S:2023-;765LT:2020-2022;Artura:2022-;Elva:2020-2022;F1:1992-1998;GT:2019-2023;GTS:2024-;MP4-12C:2011-2014;P1:2013-2015;Senna:2018-2019",
  "Mercedes-Benz": "190:1982-1993;A-Class:1997-2025;AMG GT:2014-;B-Class:2005-;C-Class:1993-;CL:1992-2014;CLA:2013-;CLC:2008-2011;CLK:1997-2010;CLS:2004-2023;E-Class:1993-;EQA:2021-;EQB:2021-;EQC:2019-2024;EQE:2022-;EQE SUV:2023-;EQS:2021-;EQS SUV:2023-;EQV:2020-;G-Class:1979-;GL:2006-2015;GLA:2014-;GLB:2019-;GLC:2015-;GLC Coupe:2016-;GLE:2015-;GLE Coupe:2015-;GLK:2008-2015;GLS:2016-;M-Class:1997-2015;R-Class:2006-2012;S-Class:1972-;SL:1954-;SLC:2016-2020;SLK:1996-2016;SLR McLaren:2003-2009;SLS AMG:2010-2015;Sprinter:1995-;Citan:2012-;T-Class:2022-;V-Class:1996-;Vaneo:2002-2005;Viano:2003-2014;Vito:1996-;X-Class:2017-2020;W123:1976-1986;W124:1984-1997",
  "MG": "Cyberster:2024-;HS:2019-;MG3:2013-;MG4:2022-;MG5:2020-;MG6:2011-2016;MGB:1962-1980;MGF:1995-2002;Midget:1961-1979;RV8:1992-1995;S5:2025-;TF:2002-2011;Maestro:1983-1991;Metro:1982-1990;Montego:1985-1991;ZR:2001-2005;ZS:2001-;ZT:2001-2005;ZT-T:2001-2005;Marvel R:2021-2023",
  "MINI": "Aceman:2024-;Clubman:2007-2024;Clubvan:2012-2014;Convertible:2004-;Cooper:2001-;Countryman:2010-;Coupe:2011-2015;Electric:2020-;Hatch:2001-;John Cooper Works:2008-;Paceman:2013-2016;Roadster:2012-2015;One:2001-2024",
  "Mitsubishi": "3000GT:1990-2000;ASX:2010-;Carisma:1995-2004;Colt:1978-2013;Eclipse:1989-2012;Eclipse Cross:2018-;FTO:1994-2000;Galant:1976-2003;Grandis:2004-2011;i-MiEV:2009-2017;L200:1978-2024;Lancer:1973-2017;Lancer Evolution:1992-2016;Mirage:2013-2019;Outlander:2001-;Pajero:1982-2021;Shogun:1982-2021;Shogun Sport:1998-2020;Space Star:1998-2023",
  "Morgan": "3 Wheeler:2011-2021;4/4:1936-2018;Aero 8:2001-2018;Plus 4:1950-;Plus 6:2019-;Plus 8:1968-2019;Plus Four:2020-;Super 3:2022-;Roadster:2004-2019",
  "Morris": "1100:1962-1971;Ital:1980-1984;Marina:1971-1980;Minor:1948-1971;Oxford:1948-1971",
  "Nissan": "100NX:1990-1996;200SX:1988-2002;300ZX:1983-2000;350Z:2003-2009;370Z:2009-2020;Almera:1995-2006;Almera Tino:2000-2006;Ariya:2022-;Bluebird:1980-1990;Cube:2009-2010;e-NV200:2014-2022;GT-R:2009-2025;Juke:2010-;Leaf:2011-;Micra:1983-;Murano:2003-2015;Navara:1997-2022;Note:2006-2017;NV200:2009-2022;Pathfinder:1987-2015;Patrol:1980-2010;Pixo:2009-2013;Primera:1990-2008;Pulsar:2014-2018;Qashqai:2007-;Qashqai+2:2008-2013;Serena:1992-2002;Skyline:1957-2002;Sunny:1966-1995;Terrano:1986-2006;Townstar:2022-;X-Trail:2001-",
  "Peugeot": "106:1991-2003;107:2005-2014;108:2014-2022;205:1983-1998;206:1998-2012;207:2006-2014;208:2012-;306:1993-2002;307:2001-2008;308:2007-;309:1985-1993;405:1987-1997;406:1995-2004;407:2004-2011;408:2023-;508:2011-;607:1999-2010;806:1994-2002;807:2002-2014;1007:2005-2009;2008:2013-;3008:2009-;4007:2007-2012;5008:2009-;Bipper:2008-2017;Boxer:1994-;Expert:1996-;Partner:1996-;Rifter:2018-;RCZ:2010-2015;Traveller:2016-;iOn:2010-2020",
  "Polestar": "1:2019-2021;2:2020-;3:2024-;4:2024-",
  "Porsche": "356:1948-1965;718 Boxster:2016-;718 Cayman:2016-;911:1964-;912:1965-1969;924:1976-1988;928:1977-1995;944:1982-1991;968:1992-1995;Boxster:1996-2016;Carrera GT:2004-2007;Cayenne:2002-;Cayman:2005-2016;Macan:2014-;Macan Electric:2024-;Panamera:2009-;Taycan:2019-",
  "Proton": "Gen-2:2004-2013;Impian:2001-2008;Persona:1993-2015;Satria:1994-2006;Savvy:2005-2011;Wira:1993-2009",
  "Renault": "4:1961-1992;4 E-Tech:2024-;5:1972-1996;5 E-Tech:2024-;Alpine A110:2017-;Arkana:2021-;Austral:2023-;Avantime:2001-2003;Captur:2013-;Clio:1990-;Espace:1984-;Fluence:2010-2016;Grand Espace:1998-2014;Grand Scenic:2004-2022;Kadjar:2015-2022;Kangoo:1997-;Koleos:2008-2019;Laguna:1994-2015;Master:1980-;Megane:1995-;Megane E-Tech:2022-;Modus:2004-2012;R19:1988-1996;R21:1986-1994;R25:1984-1992;Rafale:2024-;Scenic:1996-;Scenic E-Tech:2024-;Symbioz:2024-;Trafic:1980-;Twingo:1993-2024;Twizy:2012-2021;Vel Satis:2002-2009;Wind:2010-2013;Zoe:2013-2024",
  "Reliant": "Kitten:1975-1982;Robin:1973-2002;Rialto:1981-1998;Scimitar:1964-1986",
  "Rolls-Royce": "Corniche:1971-2002;Cullinan:2018-;Dawn:2015-2023;Ghost:2009-;Phantom:1925-;Silver Seraph:1998-2002;Silver Shadow:1965-1980;Silver Spirit:1980-1998;Silver Spur:1980-2000;Spectre:2023-;Wraith:2013-2023",
  "Rover": "25:1999-2005;45:1999-2005;75:1999-2005;100:1990-1998;200:1984-1999;400:1990-1999;600:1993-1999;800:1986-1999;Mini:1980-2000;Metro:1980-1998;P5:1958-1973;P6:1963-1977;SD1:1976-1986;Streetwise:2003-2005;CityRover:2003-2005",
  "Saab": "9-3:1998-2014;9-5:1997-2011;9-7X:2005-2009;90:1984-1987;900:1978-1998;9000:1984-1998;96:1960-1980;99:1968-1984",
  "SEAT": "Alhambra:1996-2020;Altea:2004-2015;Arona:2017-;Arosa:1997-2004;Ateca:2016-;Cordoba:1993-2009;Exeo:2009-2013;Ibiza:1984-;Leon:1999-;Malaga:1985-1993;Marbella:1986-1998;Mii:2012-2021;Tarraco:2018-;Toledo:1991-2019",
  "Skoda": "Citigo:2012-2020;Elroq:2024-;Enyaq:2021-;Superb:2001-;Estelle:1977-1990;Fabia:1999-;Favorit:1987-1995;Felicia:1994-2001;Kamiq:2019-;Karoq:2017-;Kodiaq:2016-;Octavia:1996-;Rapid:2012-2019;Roomster:2006-2015;Scala:2019-;Yeti:2009-2017;Elroq:2025-",
  "Smart": "#1:2022-;#3:2023-;Crossblade:2002-2003;ForFour:2004-2019;ForTwo:1998-2024;Roadster:2003-2005",
  "SsangYong": "Korando:1996-2024;Kyron:2005-2011;Musso:1993-2024;Rexton:2001-2024;Rodius:2004-2018;Tivoli:2015-2024;Turismo:2013-2018;Torres:2023-2024",
  "KGM": "Korando:2024-;Musso:2024-;Rexton:2024-;Tivoli:2024-;Torres:2024-",
  "Subaru": "BRZ:2012-2020;Crosstrek:2024-;Forester:1997-;Impreza:1992-2023;Justy:1984-2011;Legacy:1989-2014;Levorg:2015-2020;Outback:1995-;Solterra:2022-;SVX:1991-1996;Trezia:2011-2014;WRX STI:2014-2018;XV:2012-2023",
  "Suzuki": "Across:2020-;Alto:1979-2014;Baleno:1995-2019;Celerio:2015-2020;Grand Vitara:1998-2015;Ignis:2000-;Jimny:1998-;Kizashi:2010-2014;Liana:2001-2007;S-Cross:2013-;Splash:2008-2015;Swace:2020-;Swift:1983-;SX4:2006-2014;Vitara:1988-;Wagon R+:1997-2008;e Vitara:2025-",
  "Tesla": "Model 3:2019-;Model S:2014-;Model X:2016-;Model Y:2022-;Roadster:2008-2012;Cybertruck:2023-",
  "Toyota": "Aygo:2005-2022;Aygo X:2022-;Avensis:1997-2018;bZ4X:2022-;C-HR:2016-;Camry:1983-;Celica:1970-2006;Corolla:1966-;Corolla Cross:2022-;GR86:2022-;GR Yaris:2020-;GR Supra:2019-;GT86:2012-2021;Highlander:2021-;Hilux:1968-;iQ:2009-2014;Land Cruiser:1951-;Mirai:2015-;MR2:1984-2007;Previa:1990-2006;Prius:1997-;Prius+:2012-2021;Proace:2013-;Proace City:2019-;RAV4:1994-;Starlet:1973-1999;Supra:1978-2002;Urban Cruiser:2009-;Verso:2009-2018;Yaris:1999-;Yaris Cross:2021-;Carina:1970-1998;Corolla Verso:2001-2009",
  "TVR": "Cerbera:1996-2003;Chimaera:1992-2003;Griffith:1991-2002;Sagaris:2005-2006;Tamora:2002-2006;Tuscan:1999-2006;S Series:1986-1994",
  "Triumph": "Dolomite:1972-1980;GT6:1966-1973;Herald:1959-1971;Spitfire:1962-1980;Stag:1970-1977;TR6:1968-1976;TR7:1975-1981;Acclaim:1981-1984",
  "Vauxhall": "Adam:2013-2019;Agila:2000-2014;Ampera:2012-2015;Ampera-e:2017-2018;Antara:2007-2015;Astra:1980-;Astra GTC:2011-2018;Astra Electric:2024-;Astravan:1980-2018;Belmont:1986-1991;Calibra:1989-1997;Carlton:1978-1994;Cascada:2013-2019;Cavalier:1975-1995;Chevette:1975-1984;Combo:1994-;Combo Life:2018-;Corsa:1993-;Corsa Electric:2020-;Crossland:2017-2024;Frontera:1991-2004;Frontera (Electric):2025-;Grandland:2017-;GT:2007-2009;Insignia:2008-2022;Meriva:2003-2017;Mokka:2012-;Monaro:2004-2006;Movano:1998-;Nova:1983-1993;Omega:1994-2003;Senator:1978-1994;Signum:2003-2008;Sintra:1996-1999;Tigra:1994-2009;Vectra:1995-2008;Viva:2015-2019;Vivaro:2001-;VXR8:2007-2017;VX220:2000-2005;Zafira:1999-2019;Zafira Life:2019-",
  "Volkswagen": "Amarok:2010-;Arteon:2017-2024;Beetle:1938-2019;Bora:1999-2005;Caddy:1980-;California:2003-;Caravelle:1990-;Corrado:1988-1995;CC:2012-2016;Eos:2006-2015;Fox:2005-2011;Golf:1974-;Golf GTI:1976-;Golf R:2002-;Golf Plus:2005-2014;Golf SV:2014-2020;ID. Buzz:2022-;ID.3:2020-;ID.4:2021-;ID.5:2022-;ID.7:2024-;Jetta:1979-2018;Lupo:1998-2005;Passat:1973-;Phaeton:2002-2016;Polo:1975-;Polo GTI:1998-;Scirocco:1974-2017;Sharan:1995-2022;T-Cross:2019-;T-Roc:2017-;Taigo:2022-;Tayron:2025-;Tiguan:2007-;Tiguan Allspace:2018-2024;Touareg:2002-;Touran:2003-;Transporter:1950-;up!:2011-2023;Vento:1992-1998;Crafter:2006-;Multivan:2003-",
  "Volvo": "240:1974-1993;340:1976-1991;440:1987-1996;460:1988-1996;480:1986-1995;740:1984-1992;760:1982-1992;850:1991-1997;940:1990-1998;960:1990-1998;C30:2006-2013;C40:2021-2024;C70:1996-2013;EC40:2024-;EX30:2023-;EX40:2024-;EX90:2024-;S40:1995-2012;S60:2000-2025;S70:1997-2000;S80:1998-2016;S90:1996-2024;V40:1995-2019;V50:2004-2012;V60:2010-;V70:1996-2016;V90:1996-;XC40:2017-;XC60:2008-;XC70:2000-2016;XC90:2002-;ES90:2025-",
  "Chery": "Tiggo 4:2025-;Tiggo 7:2025-;Tiggo 8:2025-",
  "Jaecoo": "7:2024-;5:2025-",
  "Omoda": "5:2024-;E5:2024-;9:2025-",
  "GWM ORA": "03:2022-;07:2024-",
  "Leapmotor": "C10:2024-;T03:2024-",
  "Xpeng": "G6:2024-;G9:2025-",
  "Zeekr": "001:2025-;7X:2025-",
  "Fisker": "Ocean:2023-2024",
  "Lynk & Co": "01:2023-;02:2025-",
  "Hummer": "H2:2002-2009;H3:2005-2010",
  "Lada": "Niva:1977-;Riva:1980-1997;Samara:1984-1997",
  "Talbot": "Horizon:1979-1985;Samba:1981-1986;Sunbeam:1977-1981",
  "Hillman": "Avenger:1970-1976;Hunter:1966-1979;Imp:1963-1976;Minx:1932-1970",
  "Sunbeam": "Alpine:1959-1968;Rapier:1955-1976;Tiger:1964-1967",
  "Datsun": "240Z:1969-1973;260Z:1974-1978;280ZX:1978-1983;Cherry:1970-1986;Sunny:1966-1986",
  "Mercury": "Cougar:1967-2002",
  "Ariel": "Atom:2000-;Nomad:2015-",
  "Noble": "M12:2000-2008;M400:2004-2007;M600:2010-",
  "Bristol": "Blenheim:1993-2011;Fighter:2004-2011",
  "Ginetta": "G40:2010-;G55:2011-;Akula:2019-",
  "Westfield": "Sport 250:2013-;SEiGHT:1991-",
  "Bugatti": "Chiron:2016-2024;EB110:1991-1995;Veyron:2005-2015;Tourbillon:2026-",
  "Pagani": "Huayra:2011-;Zonda:1999-2011;Utopia:2023-",
  "Koenigsegg": "Agera:2011-2018;Jesko:2021-;Regera:2016-2022",
  "Maxus": "Deliver 9:2020-;eDeliver 3:2020-;eDeliver 7:2024-;Mifa 9:2022-;T90EV:2022-;T60:2019-",
  "Microcar": "MGO:2006-2013;Virgo:1998-2007",
  "Aixam": "City:2008-;Crossline:2008-",
  "Perodua": "Kelisa:2002-2006;Kenari:2000-2007;Myvi:2006-2009;Nippa:1997-2001",
  "Tata": "Indica:2003-2007;Safari:1998-2003;Xenon:2007-2013",
};

export type ModelInfo = { name: string; from: number; to: number | null };

const CURRENT = new Date().getFullYear() + 1;

export const VEHICLES: Record<string, ModelInfo[]> = Object.fromEntries(
  Object.entries(RAW)
    .filter(([, v]) => v)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([make, list]) => {
      const seen = new Set<string>();
      const models = list
        .split(";")
        .map((m) => {
          const [name, range] = m.split(":");
          const [from, to] = (range || "").split("-");
          return { name: name.trim(), from: Number(from) || 1960, to: to ? Number(to) : null };
        })
        .filter((m) => (seen.has(m.name) ? false : (seen.add(m.name), true)))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
      return [make, models];
    }),
);

export const MAKES = Object.keys(VEHICLES);

export function yearsFor(make: string, model: string): string[] {
  const m = VEHICLES[make]?.find((x) => x.name === model);
  const from = Math.max(m?.from ?? 1960, 1950);
  const to = Math.min(m?.to ?? CURRENT, CURRENT);
  const years: string[] = [];
  for (let y = to; y >= from; y--) years.push(String(y));
  return years;
}
