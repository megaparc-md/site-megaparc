/**
 * COMMERCIAL DESK — the server's own words in the interface language (OWNER «PREMIUM REAL ESTATE WORKSPACE» acceptance §7, 04.12.2026; agreed
 * with the Release Manager: no server change, remote.ts / actions.ts untouched).
 *
 * The server writes the journal (activity.detail), the system lines of a dialogue and the answers to an action in Russian; the transport
 * (remote.ts) composes its notices from them. Their set is finite: this module turns each known sentence — exact, or a template whose names,
 * numbers, codes and dates are kept as they are — into RO or EN. Free text written by people (a comment, a reason, a message) never matches
 * a rule (every rule is anchored on a sentence of the server) and is shown as written; an unknown sentence falls back to the original.
 * Russian stays the server's text, except where the server puts a raw code into it (a stage, a dialogue status, role codes) — there every
 * language shows the code's name. Coverage: scripts/qa-desk-server-texts.mjs extracts every Russian literal of server/assistant/src,
 * remote.ts, actions.ts and store.ts and fails on one that is neither translated here nor registered in NOT_SHOWN with its reason.
 * Dependency-free on purpose (the coverage script loads it straight in Node).
 */
export type Lang = "ro" | "ru" | "en";
type Two = { ro: string; en: string };
type Three = Two & { ru: string };
type Lx = "ro" | "en";

/* ------------------------------------------------------------------ */
/* Words that go into sentences                                         */
/* ------------------------------------------------------------------ */

/** the parts the server and the transport join into sentences: action labels, refusal reasons, duties, offer channels, staff changes */
const PART: Record<string, Two> = {
  // the transport's action labels (actions.ts)
  "создание визита": { ro: "crearea vizitei", en: "creating the visit" }, "подтверждение": { ro: "confirmarea", en: "confirmation" }, "отклонение": { ro: "refuzul", en: "declining" },
  "отмена визита": { ro: "anularea vizitei", en: "cancelling the visit" }, "перенос": { ro: "mutarea", en: "moving" }, "назначение проводящего": { ro: "atribuirea celui care conduce vizionarea", en: "assigning who conducts" },
  "результат просмотра": { ro: "rezultatul vizionării", en: "the viewing result" }, "карточка клиента": { ro: "fișa clientului", en: "the client card" }, "комментарий": { ro: "comentariul", en: "the comment" },
  "следующее действие": { ro: "următoarea acțiune", en: "the next action" }, "отметка о переданном предложении": { ro: "marcarea ofertei transmise", en: "marking the offer as handed over" },
  "просмотр контактов": { ro: "vizualizarea contactelor", en: "viewing the contacts" }, "этап переговоров": { ro: "etapa negocierilor", en: "the negotiation stage" }, "ответственный": { ro: "responsabilul", en: "the owner" },
  "назначение ответственных": { ro: "atribuirea responsabililor", en: "assigning responsibility" }, "передача клиента": { ro: "transferul clientului", en: "transferring the client" },
  "объединение карточек": { ro: "unirea fișelor", en: "merging the cards" }, "разные клиенты": { ro: "clienți diferiți", en: "different clients" }, "блокировка времени": { ro: "blocarea timpului", en: "blocking time" },
  "снятие блокировки": { ro: "ridicarea blocării", en: "lifting the block" }, "нерабочий день": { ro: "ziua nelucrătoare", en: "the non-working day" }, "параметры записи": { ro: "parametrii programării", en: "the booking parameters" },
  "новый сотрудник": { ro: "angajatul nou", en: "the new employee" }, "сотрудник": { ro: "angajatul", en: "the employee" }, "личные часы": { ro: "orele proprii", en: "own hours" }, "отсутствие": { ro: "absența", en: "the absence" },
  "передача ответственности": { ro: "transferul responsabilității", en: "transferring responsibility" }, "принятие обращения": { ro: "preluarea solicitării", en: "accepting the enquiry" },
  "ответ клиенту": { ro: "răspunsul către client", en: "the reply to the client" }, "оператор диалога": { ro: "operatorul dialogului", en: "the dialogue operator" }, "статус диалога": { ro: "statusul dialogului", en: "the dialogue status" },
  "связь с карточкой": { ro: "legarea de fișă", en: "linking to the card" }, "загрузка записей": { ro: "încărcarea înregistrărilor", en: "loading the records" },
  "коммерческая возможность": { ro: "oportunitatea comercială", en: "the commercial opportunity" }, "итог переговоров": { ro: "rezultatul negocierilor", en: "the negotiation outcome" },
  "возобновление переговоров": { ro: "reluarea negocierilor", en: "reopening the negotiations" },
  "удаление данных клиента": { ro: "ștergerea datelor clientului", en: "erasing the client’s data" }, "удаление диалога": { ro: "ștergerea dialogului", en: "erasing the dialogue" },
  // Stage A — the session's own actions (remote.ts, actions.ts)
  "удаление диалога 999.md": { ro: "ștergerea dialogului 999.md", en: "erasing the 999.md dialogue" }, "выход на всех устройствах": { ro: "ieșirea de pe toate dispozitivele", en: "signing out on every device" },
  "выход на устройстве": { ro: "ieșirea de pe dispozitiv", en: "signing out on the device" }, "выход из Commercial Desk": { ro: "ieșirea din Commercial Desk", en: "signing out of Commercial Desk" }, "завершение сеансов сотрудника": { ro: "încheierea sesiunilor angajatului", en: "ending the employee’s sessions" },
  // the server's refusals (remote.ts reasons)
  "у диалога есть карточка клиента — удалите данные через карточку": { ro: "dialogul are o fișă de client — ștergeți datele din fișă", en: "the dialogue has a client card — erase the data from the card" },
  "здесь удаляется только диалог 999.md без карточки": { ro: "aici se șterge doar un dialog 999.md fără fișă", en: "only a 999.md dialogue without a card is erased here" },
  "у вашей роли нет этого права": { ro: "rolul dumneavoastră nu are acest drept", en: "your role does not have this right" }, "это время уже занято": { ro: "această oră este deja ocupată", en: "this time is already taken" },
  "сотрудник занят в это время": { ro: "angajatul este ocupat la această oră", en: "the employee is busy at that time" }, "состояние уже изменилось": { ro: "starea s-a schimbat deja", en: "the state has already changed" },
  "просмотр ещё не начался": { ro: "vizionarea nu a început încă", en: "the viewing has not started yet" }, "обращение уже принял другой сотрудник": { ro: "solicitarea a fost deja preluată de alt angajat", en: "another employee has already accepted the enquiry" },
  "нельзя оставить кабинет без администратора": { ro: "cabinetul nu poate rămâne fără administrator", en: "the Desk cannot be left without an administrator" },
  "этот администратор защищён настройками сервера": { ro: "acest administrator este protejat de setările serverului", en: "this administrator is protected by the server settings" },
  "такой Telegram ID или e-mail уже есть": { ro: "acest Telegram ID sau e-mail există deja", en: "this Telegram ID or e-mail already exists" },
  "выберите активного сотрудника, чья роль позволяет принять эту работу": { ro: "alegeți un angajat activ al cărui rol permite preluarea acestei lucrări", en: "choose an active employee whose role can take this work" },
  "запись удалена": { ro: "înregistrarea a fost ștearsă", en: "the record was erased" }, "диалог удалён": { ro: "dialogul a fost șters", en: "the dialogue was erased" },
  "слишком много действий подряд — подождите минуту": { ro: "prea multe acțiuni la rând — așteptați un minut", en: "too many actions in a row — wait a minute" }, "нет соединения с сервером": { ro: "nu există conexiune cu serverul", en: "no connection to the server" },
  "не удалось проверить доступ в Telegram — повторите позже": { ro: "accesul în Telegram nu a putut fi verificat — încercați mai târziu", en: "Telegram access could not be checked — try again later" },
  "у вас ещё нет роли": { ro: "încă nu aveți un rol", en: "you do not have a role yet" }, "эта запись закреплена за другим сотрудником": { ro: "această înregistrare este atribuită altui angajat", en: "this record belongs to another employee" },
  "этот контакт уже есть в карточке, которую ведёт другой сотрудник: запись не создана — передайте обращение администратору или ответственному сотруднику": { ro: "acest contact există deja într-o fișă condusă de alt angajat: înregistrarea nu a fost creată — transmiteți solicitarea administratorului sau angajatului responsabil", en: "this contact is already on a card another employee owns: nothing was created — pass the enquiry to the administrator or the responsible employee" },
  "просмотр уже прошёл — новую дату назначает сотрудник, который ведёт клиента": { ro: "vizionarea a trecut deja — noua dată o stabilește angajatul care conduce clientul", en: "the viewing is already over — the employee who owns the client sets a new date" },
  "укажите канал, через который предложение передано клиенту": { ro: "indicați canalul prin care oferta a fost transmisă clientului", en: "give the channel the offer was handed over by" },
  "укажите, когда предложение передано клиенту (не позже текущего момента)": { ro: "indicați când a fost transmisă oferta (nu mai târziu de momentul actual)", en: "give when the offer was handed over (not later than now)" },
  // Stage A — the refusals and words of the session and the step-up (remote.ts)
  "нужно подтверждение кодом из Telegram": { ro: "este necesară confirmarea cu un cod din Telegram", en: "a confirmation with a code from Telegram is needed" },
  "запрос отклонён проверкой безопасности — обновите страницу": { ro: "cererea a fost respinsă de verificarea de securitate — reîncărcați pagina", en: "the security check refused the request — reload the page" },
  "этот вход в кабинет отключён — откройте кабинет по новой ссылке": { ro: "această intrare în cabinet este dezactivată — deschideți cabinetul cu un link nou", en: "this way into the Desk is switched off — open the Desk with a new link" },
  "запись не найдена": { ro: "înregistrarea nu a fost găsită", en: "the record was not found" }, "бот не смог отправить сообщение": { ro: "botul nu a putut trimite mesajul", en: "the bot could not send the message" },
  "сеанс завершён — войдите снова": { ro: "sesiunea s-a încheiat — autentificați-vă din nou", en: "the session ended — sign in again" },
  "сервер ещё не поддерживает это действие": { ro: "serverul nu suportă încă această acțiune", en: "the server does not support this action yet" },
  "сервер не подтвердил выход — сеанс на этом устройстве ещё действует, повторите": { ro: "serverul nu a confirmat ieșirea — sesiunea pe acest dispozitiv este încă activă, repetați", en: "the server did not confirm the sign-out — the session on this device is still valid, try again" },
  "бот не смог отправить код: откройте чат с ботом MEGAPARC, нажмите «Start» и повторите": { ro: "botul nu a putut trimite codul: deschideți chatul cu botul MEGAPARC, apăsați «Start» și repetați", en: "the bot could not send the code: open the chat with the MEGAPARC bot, press “Start” and try again" },
  "слишком много кодов за час — подождите": { ro: "prea multe coduri într-o oră — așteptați", en: "too many codes in an hour — please wait" },
  "код неверный или устарел": { ro: "codul este greșit sau a expirat", en: "the code is wrong or has expired" },
  "слишком много попыток — запросите новый код": { ro: "prea multe încercări — cereți un cod nou", en: "too many attempts — request a new code" },
  // the staff change the administrator's «end all sessions» writes (the sentence «Сотрудник «…»: …» above)
  "все сеансы Commercial Desk завершены администратором": { ro: "toate sesiunile Commercial Desk au fost încheiate de administrator", en: "all Commercial Desk sessions were ended by the administrator" },
  // duties (the journal of an assignment)
  "отвечает за клиента": { ro: "răspunde de client", en: "owns the client" }, "ведёт переговоры": { ro: "conduce negocierile", en: "leads negotiations" }, "ведёт чат": { ro: "conduce chatul", en: "handles the chat" }, "проводит просмотр": { ro: "efectuează vizionarea", en: "conducts the viewing" },
  // offer channels as the server and the demonstration write them
  "e-mail": { ro: "e-mail", en: "e-mail" }, "лично на встрече": { ro: "personal, la întâlnire", en: "in person" }, "по телефону": { ro: "telefonic", en: "by phone" }, "другой канал": { ro: "alt canal", en: "another channel" },
  "Лично на встрече": { ro: "Personal, la întâlnire", en: "In person" }, "По телефону": { ro: "Telefonic", en: "By phone" }, "Другой канал": { ro: "Alt canal", en: "Another channel" },
  // staff changes
  "доступ включён": { ro: "acces activat", en: "access on" }, "доступ отключён": { ro: "acces dezactivat", en: "access off" }, "проводит просмотры": { ro: "efectuează vizionări", en: "conducts viewings" },
  "не проводит просмотры": { ro: "nu efectuează vizionări", en: "does not conduct viewings" }, "объекты изменены": { ro: "obiectele au fost modificate", en: "properties changed" }, "данные изменены": { ro: "datele au fost modificate", en: "details changed" },
  "передавать было нечего": { ro: "nu a fost nimic de transferat", en: "there was nothing to transfer" },
  // words the server puts in place of a person or a value
  "нет": { ro: "niciunul", en: "none" }, "никто": { ro: "nimeni", en: "nobody" }, "не назначен": { ro: "neatribuit", en: "not assigned" },
};
/** words that only ever live inside a sentence — never translated when they stand alone (a person could write «нет» as a whole note) */
const FRAGMENT_ONLY = new Set(["нет", "никто", "сотрудник", "не назначен"]);
const ROLE: Record<string, Three> = {
  administrator: { ru: "Администратор", ro: "Administrator", en: "Administrator" }, manager: { ru: "Коммерческий менеджер", ro: "Manager comercial", en: "Commercial manager" },
  operator: { ru: "Оператор чата", ro: "Operator chat", en: "Chat operator" }, specialist: { ru: "Специалист по объекту", ro: "Specialist obiect", en: "Property specialist" }, management: { ru: "Руководство", ro: "Conducere", en: "Management" },
};
/** a stage code (client.stage) and a dialogue status (code, or its Romanian name from the Telegram bot) → the name in each language */
const STAGE: Record<string, Three> = {
  new: { ru: "новое обращение", ro: "solicitare nouă", en: "new enquiry" }, visit_planned: { ru: "просмотр назначен", ro: "vizionare programată", en: "viewing planned" }, visited: { ru: "просмотр состоялся", ro: "vizionare efectuată", en: "viewing held" },
  offer_sent: { ru: "предложение отправлено", ro: "ofertă trimisă", en: "offer sent" }, negotiation: { ru: "переговоры", ro: "negocieri", en: "negotiation" }, won: { ru: "договор аренды", ro: "contract de închiriere", en: "lease signed" }, lost: { ru: "без договора", ro: "fără contract", en: "no lease" },
};
const TALK: Record<string, Three> = {
  new: { ru: "новое", ro: "nou", en: "new" }, progress: { ru: "в работе", ro: "în lucru", en: "in progress" }, viewing: { ru: "просмотр", ro: "vizionare", en: "viewing" }, negotiation: { ru: "переговоры", ro: "negocieri", en: "negotiation" }, closed: { ru: "закрыто", ro: "închis", en: "closed" },
  // the bot's own (Romanian) names, as they reach the journal from Telegram
  "Nouă": { ru: "новое", ro: "nou", en: "new" }, "În lucru": { ru: "в работе", ro: "în lucru", en: "in progress" }, "Vizită programată": { ru: "просмотр", ro: "vizionare", en: "viewing" }, "În negociere": { ru: "переговоры", ro: "negocieri", en: "negotiation" }, "Închisă": { ru: "закрыто", ro: "închis", en: "closed" },
  // the demonstration's Russian names
  "Новое": { ru: "Новое", ro: "nou", en: "new" }, "В работе": { ru: "В работе", ro: "în lucru", en: "in progress" }, "Просмотр": { ru: "Просмотр", ro: "vizionare", en: "viewing" }, "Переговоры": { ru: "Переговоры", ro: "negocieri", en: "negotiation" }, "Закрыто": { ru: "Закрыто", ro: "închis", en: "closed" },
};
/** the server's refusal codes the transport passes on raw (remote.ts knows only some of them) — words in every language, Russian included */
const CODE: Record<string, Three> = {
  not_found: { ru: "запись не найдена", ro: "înregistrarea nu a fost găsită", en: "the record was not found" },
  holder_changed: { ru: "диалог уже ведёт другой сотрудник", ro: "dialogul îl conduce deja alt angajat", en: "another employee now handles the dialogue" },
  scope_changed: { ru: "запись изменилась у другого сотрудника — обновите страницу и повторите", ro: "înregistrarea a fost schimbată de alt angajat — reîncărcați și repetați", en: "another employee changed the record — reload and try again" },
  scope_changed_guard: { ru: "запись изменилась у другого сотрудника — обновите страницу и повторите", ro: "înregistrarea a fost schimbată de alt angajat — reîncărcați și repetați", en: "another employee changed the record — reload and try again" },
  receiver_changed: { ru: "получатель изменился — выберите сотрудника снова", ro: "destinatarul s-a schimbat — alegeți din nou angajatul", en: "the receiver changed — choose the employee again" },
  unauthorised: { ru: "сессия закончилась — войдите снова", ro: "sesiunea s-a încheiat — autentificați-vă din nou", en: "the session ended — sign in again" },
  not_in_that_state: { ru: "состояние уже изменилось", ro: "starea s-a schimbat deja", en: "the state has already changed" },
  contact_needed: { ru: "нужны имя и телефон или e-mail клиента", ro: "sunt necesare numele și telefonul sau e-mailul clientului", en: "the client’s name and a phone or e-mail are needed" },
  too_many_requests: { ru: "слишком много действий подряд — подождите минуту", ro: "prea multe acțiuni la rând — așteptați un minut", en: "too many actions in a row — wait a minute" },
  busy: { ru: "сотрудник занят в это время", ro: "angajatul este ocupat la această oră", en: "the employee is busy at that time" },
  slot: { ru: "время недоступно", ro: "ora nu este disponibilă", en: "the time is not available" },
  week: { ru: "часы не распознаны", ro: "orele nu au fost recunoscute", en: "the hours were not recognised" },
  dates: { ru: "проверьте даты", ro: "verificați datele", en: "check the dates" }, date: { ru: "проверьте дату", ro: "verificați data", en: "check the date" },
  name: { ru: "укажите имя", ro: "indicați numele", en: "give the name" }, roles: { ru: "нужна хотя бы одна роль", ro: "este necesar cel puțin un rol", en: "at least one role is needed" },
  email: { ru: "проверьте e-mail", ro: "verificați e-mailul", en: "check the e-mail" }, text: { ru: "пустой текст", ro: "text gol", en: "empty text" }, empty: { ru: "пустой текст", ro: "text gol", en: "empty text" },
  title: { ru: "укажите название", ro: "indicați denumirea", en: "give the title" }, stage: { ru: "недопустимый этап", ro: "etapă nepermisă", en: "stage not allowed" }, status: { ru: "недопустимый статус", ro: "status nepermis", en: "status not allowed" },
  block: { ru: "проверьте интервал блокировки", ro: "verificați intervalul blocării", en: "check the block interval" }, duties: { ru: "выберите функции", ro: "alegeți funcțiile", en: "choose the functions" },
  handover: { ru: "передача невозможна", ro: "transferul nu este posibil", en: "the transfer is not possible" }, nothing: { ru: "изменений нет", ro: "nu există modificări", en: "nothing to change" },
  into: { ru: "выберите карточку для объединения", ro: "alegeți fișa pentru unire", en: "choose the card to merge into" }, client: { ru: "клиент не найден", ro: "clientul nu a fost găsit", en: "the client was not found" },
  visit: { ru: "визит не найден", ro: "vizita nu a fost găsită", en: "the visit was not found" }, conversation: { ru: "диалог не найден", ro: "dialogul nu a fost găsit", en: "the dialogue was not found" },
  property: { ru: "объект недоступен", ro: "obiectul nu este disponibil", en: "the property is not available" }, bad_request: { ru: "неверный запрос", ro: "cerere incorectă", en: "bad request" },
  // commercial opportunities (OWNER «LOST DEALS …», 04.12.2026: server/assistant/src/visits/opportunities.ts)
  exists: { ru: "такая возможность уже открыта", ro: "această oportunitate este deja deschisă", en: "this opportunity is already open" },
  outcome: { ru: "выберите итог переговоров", ro: "alegeți rezultatul negocierilor", en: "choose the outcome" },
  reason: { ru: "причина не из списка", ro: "motivul nu este din listă", en: "the reason is not on the list" },
  reason_required: { ru: "укажите основную причину (можно «Причина неизвестна»)", ro: "indicați motivul principal (se poate „Motiv necunoscut”)", en: "give the primary reason («Reason unknown» is allowed)" },
  basis_required: { ru: "укажите, назвал ли причину клиент", ro: "indicați dacă motivul l-a numit clientul", en: "say whether the client stated the reason" },
  note_required: { ru: "поясните причину «Другое»", ro: "explicați motivul „Altele”", en: "explain the reason «Other»" },
  next_contact: { ru: "укажите дату следующего контакта (в пределах двух лет)", ro: "indicați data următorului contact (în cel mult doi ani)", en: "give the next contact date (within two years)" },
  finance: { ru: "проверьте финансовые поля", ro: "verificați câmpurile financiare", en: "check the financial fields" },
  category: { ru: "категория не из списка", ro: "categoria nu este din listă", en: "the category is not on the list" },
  area: { ru: "проверьте площадь", ro: "verificați suprafața", en: "check the area" },
  closed_at: { ru: "дата итога не может быть раньше появления возможности", ro: "data rezultatului nu poate fi anterioară apariției oportunității", en: "the outcome date cannot precede the opportunity" },
  state: { ru: "состояние уже изменилось", ro: "starea s-a schimbat deja", en: "the state has already changed" },
};

/* ------------------------------------------------------------------ */
/* Commercial opportunities: the classifier's codes in each language     */
/* (OWNER «LOST DEALS MANAGEMENT & COMMERCIAL INTELLIGENCE», 04.12.2026) */
/* ------------------------------------------------------------------ */

/** the outcome of negotiations */
export const OUTCOME_NAME: Record<string, Three> = {
  won: { ru: "Договор заключён", ro: "Contract încheiat", en: "Lease agreed" },
  client_declined: { ru: "Клиент отказался", ro: "Clientul a renunțat", en: "Client declined" },
  megaparc_declined: { ru: "MEGAPARC отказал", ro: "MEGAPARC a refuzat", en: "MEGAPARC declined" },
  competitor: { ru: "Выбран конкурент", ro: "A ales un concurent", en: "Chose a competitor" },
  postponed: { ru: "Отложено", ro: "Amânat", en: "Postponed" },
  no_response: { ru: "Нет ответа", ro: "Fără răspuns", en: "No response" },
  not_target: { ru: "Нецелевое обращение", ro: "Solicitare nețintă", en: "Not a target enquiry" },
  duplicate: { ru: "Дубликат", ro: "Duplicat", en: "Duplicate" },
};
export const REASON_GROUP_NAME: Record<string, Three> = {
  financial: { ru: "Финансы", ro: "Financiar", en: "Financial" }, premises: { ru: "Помещение", ro: "Spațiul", en: "Premises" },
  engineering: { ru: "Инженерные системы", ro: "Sisteme tehnice", en: "Engineering" }, location: { ru: "Локация", ro: "Locația", en: "Location" },
  terms: { ru: "Условия договора", ro: "Condițiile contractului", en: "Lease terms" }, competition: { ru: "Конкуренция", ro: "Concurența", en: "Competition" },
  client: { ru: "Обстоятельства клиента", ro: "Situația clientului", en: "Client’s circumstances" }, megaparc: { ru: "Работа MEGAPARC", ro: "Activitatea MEGAPARC", en: "MEGAPARC’s work" },
  owner: { ru: "Отказ собственника", ro: "Refuzul proprietarului", en: "Owner’s refusal" }, other: { ru: "Другое", ro: "Altele", en: "Other" },
};
export const REASON_NAME: Record<string, Three> = {
  fin_rate_high: { ru: "Высокая ставка аренды", ro: "Chirie prea mare", en: "Rent too high" },
  fin_deposit_high: { ru: "Высокий депозит", ro: "Garanție prea mare", en: "Deposit too high" },
  fin_indexation: { ru: "Индексация арендной платы", ro: "Indexarea chiriei", en: "Rent indexation" },
  fin_utilities: { ru: "Коммунальные расходы", ro: "Costurile utilităților", en: "Utility costs" },
  fin_fitout_costs: { ru: "Затраты на ремонт и оснащение", ro: "Costurile de amenajare", en: "Fit-out costs" },
  fin_insufficient_funding: { ru: "Недостаточно финансирования", ro: "Finanțare insuficientă", en: "Insufficient funding" },
  prem_area_small: { ru: "Площадь слишком мала", ro: "Suprafața prea mică", en: "Area too small" },
  prem_area_large: { ru: "Площадь слишком велика", ro: "Suprafața prea mare", en: "Area too large" },
  prem_layout: { ru: "Планировка", ro: "Compartimentarea", en: "Layout" },
  prem_structure: { ru: "Конструктив здания", ro: "Structura clădirii", en: "Building structure" },
  prem_commercial_share: { ru: "Доля торговой площади", ro: "Ponderea suprafeței comerciale", en: "Share of sales area" },
  prem_condition: { ru: "Состояние помещения", ro: "Starea spațiului", en: "Condition of the premises" },
  eng_power: { ru: "Электрическая мощность", ro: "Puterea electrică", en: "Electrical capacity" },
  eng_ventilation: { ru: "Вентиляция и вытяжка", ro: "Ventilație și evacuare", en: "Ventilation and extraction" },
  eng_ac: { ru: "Кондиционирование", ro: "Climatizare", en: "Air conditioning" },
  eng_heating: { ru: "Отопление", ro: "Încălzire", en: "Heating" },
  eng_other: { ru: "Другие инженерные системы", ro: "Alte sisteme tehnice", en: "Other engineering systems" },
  loc_parking: { ru: "Парковка", ro: "Parcarea", en: "Parking" },
  loc_transport: { ru: "Общественный транспорт", ro: "Transportul public", en: "Public transport" },
  loc_traffic: { ru: "Пешеходный и автомобильный поток", ro: "Fluxul de pietoni și auto", en: "Footfall and traffic" },
  loc_surroundings: { ru: "Окружение", ro: "Împrejurimile", en: "Surroundings" },
  loc_visibility: { ru: "Видимость", ro: "Vizibilitatea", en: "Visibility" },
  term_duration: { ru: "Срок договора", ro: "Durata contractului", en: "Lease duration" },
  term_rent_free: { ru: "Арендные каникулы", ro: "Perioada fără chirie", en: "Rent-free period" },
  term_guarantees: { ru: "Гарантии", ro: "Garanțiile", en: "Guarantees" },
  term_restrictions: { ru: "Ограничения использования", ro: "Restricții de utilizare", en: "Use restrictions" },
  term_availability_date: { ru: "Дата доступности помещения", ro: "Data disponibilității spațiului", en: "Availability date" },
  comp_lower_rate: { ru: "У конкурента ставка ниже", ro: "Chirie mai mică la concurent", en: "Lower rent elsewhere" },
  comp_better_terms: { ru: "У конкурента условия лучше", ro: "Condiții mai bune la concurent", en: "Better terms elsewhere" },
  comp_better_space: { ru: "У конкурента помещение лучше", ro: "Spațiu mai bun la concurent", en: "Better space elsewhere" },
  comp_better_location: { ru: "У конкурента локация лучше", ro: "Locație mai bună la concurent", en: "Better location elsewhere" },
  cli_plans_changed: { ru: "Изменились планы клиента", ro: "Planurile clientului s-au schimbat", en: "The client’s plans changed" },
  cli_opening_cancelled: { ru: "Открытие отменено", ro: "Deschiderea a fost anulată", en: "Opening cancelled" },
  cli_financial_limits: { ru: "Финансовые ограничения клиента", ro: "Limitele financiare ale clientului", en: "The client’s financial limits" },
  cli_no_decision: { ru: "Клиент не принял решение", ro: "Clientul nu a luat o decizie", en: "No decision by the client" },
  mp_slow_response: { ru: "Медленный ответ", ro: "Răspuns lent", en: "Slow response" },
  mp_viewing_time: { ru: "Неудобное время просмотра", ro: "Ora vizionării nepotrivită", en: "Viewing time unsuitable" },
  mp_late_offer: { ru: "Предложение отправлено поздно", ro: "Oferta trimisă târziu", en: "Offer sent late" },
  mp_insufficient_support: { ru: "Недостаточное сопровождение", ro: "Asistență insuficientă", en: "Insufficient support" },
  own_activity: { ru: "Вид деятельности", ro: "Tipul activității", en: "Type of business" },
  own_concept: { ru: "Концепция", ro: "Conceptul", en: "Concept" },
  own_financial_reliability: { ru: "Финансовая надёжность", ro: "Fiabilitatea financiară", en: "Financial reliability" },
  own_client_terms: { ru: "Условия клиента", ro: "Condițiile clientului", en: "The client’s terms" },
  own_legal_technical: { ru: "Юридические или технические причины", ro: "Motive juridice sau tehnice", en: "Legal or technical reasons" },
  other: { ru: "Другое", ro: "Altele", en: "Other" },
  unknown: { ru: "Причина неизвестна", ro: "Motiv necunoscut", en: "Reason unknown" },
};
export const CATEGORY_NAME: Record<string, Three> = {
  retail: { ru: "Ритейл", ro: "Retail", en: "Retail" }, food: { ru: "Общепит", ro: "Alimentație publică", en: "Food & beverage" }, showroom: { ru: "Шоурум", ro: "Showroom", en: "Showroom" },
  services: { ru: "Услуги", ro: "Servicii", en: "Services" }, office: { ru: "Офис", ro: "Birou", en: "Office" }, production: { ru: "Производство", ro: "Producție", en: "Production" }, other: { ru: "Другое", ro: "Altele", en: "Other" },
};
/** a property id of the server's line → its name (the server writes ids into the opportunity lines) */
const PROPERTY: Record<string, string> = { "moscova-20": "Moscova 20", "moscova-9": "Moscova 9", "dacia-31": "Dacia 31", "creanga-78": "Creangă 78", m20: "Moscova 20" };
export const propertyOfId = (id: string) => PROPERTY[id] ?? id.split("-").map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
const where = (id: string, unit: string | undefined) => `${propertyOfId(id)}${unit ? ` · ${unit}` : ""}`;
const withNote = (note: string | undefined) => (note ? ` — ${note}` : "");
const reason =(text: string, lang: Lang) => (lang === "ru" ? CODE[text]?.ru ?? text : PART[text]?.[lang] ?? CODE[text]?.[lang] ?? text);
const L = (lang: Lx, ro: string, en: string) => (lang === "ro" ? ro : en);
const part = (text: string, lang: Lx) => PART[text]?.[lang] ?? EXACT[text]?.[lang] ?? text;
const roleList = (list: string, lang: Lang) => list.split(/,\s*/).map((code) => ROLE[code]?.[lang] ?? code).join(", ");
const COUNT: Record<string, Two> = { "клиентов": { ro: "clienți", en: "clients" }, "переговоров": { ro: "negocieri", en: "negotiations" }, "диалогов": { ro: "dialoguri", en: "dialogues" }, "просмотров": { ro: "vizionări", en: "viewings" } };
const countItem = (item: string, lang: Lx) => {
  const left = item.match(/^(?:не передано просмотров|просмотров не передано) \(получатель занят\): (.+)$/);
  if (left) return L(lang, `vizionări netransferate (destinatarul este ocupat): ${left[1]}`, `viewings not transferred (the receiver is busy): ${left[1]}`);
  const m = item.match(/^(клиентов|переговоров|диалогов|просмотров): (.+)$/);
  return m ? `${COUNT[m[1]][lang]}: ${m[2]}` : part(item, lang);
};
const changeItem = (item: string, lang: Lang) => {
  const r = item.match(/^роли: (.+?)(?: → (.+))?$/);
  if (r) return `${lang === "ru" ? "роли" : lang === "ro" ? "roluri" : "roles"}: ${roleList(r[1], lang)}${r[2] ? ` → ${roleList(r[2], lang)}` : ""}`;
  if (lang === "ru") return item;
  const o = item.match(/^объекты: (.+)$/);
  if (o) return `${L(lang, "obiecte", "properties")}: ${part(o[1], lang)}`;
  return part(item, lang);
};
const person = (name: string, lang: Lx) => part(name, lang);

/* ------------------------------------------------------------------ */
/* Whole sentences                                                       */
/* ------------------------------------------------------------------ */

const EXACT: Record<string, Two> = {
  // the journal
  "Первый администратор (создатель группы) создан при первом входе.": { ro: "Primul administrator (creatorul grupului) a fost creat la prima autentificare.", en: "The first administrator (the group’s creator) was created at the first sign-in." },
  "Создателю группы возвращена роль администратора.": { ro: "Creatorului grupului i s-a redat rolul de administrator.", en: "The group’s creator got the administrator role back." },
  "Вход в Commercial Desk.": { ro: "Autentificare în Commercial Desk.", en: "Signed in to Commercial Desk." },
  // Stage A — the journal of the sessions
  "Вход в Commercial Desk (доверенное устройство, до 30 дней).": { ro: "Autentificare în Commercial Desk (dispozitiv de încredere, până la 30 de zile).", en: "Signed in to Commercial Desk (trusted device, up to 30 days)." },
  "Подтверждение кодом из Telegram для важного действия.": { ro: "Confirmare cu un cod din Telegram pentru o acțiune importantă.", en: "Confirmed with a code from Telegram for an important action." },
  "Выход из Commercial Desk на одном устройстве.": { ro: "Ieșire din Commercial Desk pe un dispozitiv.", en: "Signed out of Commercial Desk on one device." },
  "Выход из Commercial Desk на всех устройствах.": { ro: "Ieșire din Commercial Desk pe toate dispozitivele.", en: "Signed out of Commercial Desk on every device." },
  "Руководство открыло полную карточку клиента (контакты и заметки) на 30 минут.": { ro: "Conducerea a deschis fișa completă a clientului (contacte și note) pentru 30 de minute.", en: "Management opened the full client card (contacts and notes) for 30 minutes." },
  "Руководство открыло контакты диалога на 30 минут.": { ro: "Conducerea a deschis contactele dialogului pentru 30 de minute.", en: "Management opened the dialogue’s contacts for 30 minutes." },
  "Текст скрыт — запись вне вашей ответственности.": { ro: "Text ascuns — înregistrarea nu este în responsabilitatea dumneavoastră.", en: "Text hidden — the record is outside your responsibility." },
  "Клиент зарегистрирован сотрудником.": { ro: "Clientul a fost înregistrat de un angajat.", en: "The client was registered by an employee." },
  "Диалог связан с карточкой клиента.": { ro: "Dialogul a fost legat de fișa clientului.", en: "The dialogue was linked to the client card." },
  "Просмотр состоялся.": { ro: "Vizionarea a avut loc.", en: "The viewing took place." },
  "Клиент не пришёл.": { ro: "Clientul nu a venit.", en: "The client did not come." },
  "Переговоры завершены: договор аренды.": { ro: "Negocieri încheiate: contract de închiriere.", en: "Negotiations closed: lease signed." },
  "Переговоры завершены без договора.": { ro: "Negocieri încheiate fără contract.", en: "Negotiations closed without a lease." },
  "Потребности клиента обновлены.": { ro: "Nevoile clientului au fost actualizate.", en: "The client’s needs were updated." },
  "Назначено следующее действие.": { ro: "A fost stabilită următoarea acțiune.", en: "A next action was set." },
  "Следующее действие снято.": { ro: "Următoarea acțiune a fost eliminată.", en: "The next action was removed." },
  "Карточки объединены сотрудником.": { ro: "Fișele au fost unite de un angajat.", en: "The cards were merged by an employee." },
  "Данные клиента удалены по запросу; связанные переписки удаляются.": { ro: "Datele clientului au fost șterse la cerere; corespondența legată se șterge.", en: "The client’s data was erased on request; the linked dialogues are being erased." },
  "Проверено сотрудником: это другой клиент, карточки не объединены.": { ro: "Verificat de un angajat: este alt client, fișele nu au fost unite.", en: "Checked by an employee: a different client, the cards were not merged." },
  "Параметры записи изменены.": { ro: "Parametrii programării au fost modificați.", en: "The booking parameters were changed." },
  "Блокировка времени снята.": { ro: "Blocarea timpului a fost ridicată.", en: "The time block was lifted." },
  // the neutral lines an erase / the term leaves of an opportunity's journal (Codex LD-P1-005)
  "Итог переговоров записан.": { ro: "Rezultatul negocierilor a fost înregistrat.", en: "The negotiation outcome was recorded." },
  "Переговоры возобновлены.": { ro: "Negocierile au fost reluate.", en: "Negotiations reopened." },
  "Новая коммерческая возможность.": { ro: "Oportunitate comercială nouă.", en: "New commercial opportunity." },
  "Коммерческая возможность изменена.": { ro: "Oportunitatea comercială a fost modificată.", en: "Commercial opportunity changed." },
  "Отмечено коммерческое предложение.": { ro: "Ofertă comercială marcată.", en: "A commercial offer was marked." },
  "Из Telegram.": { ro: "Din Telegram.", en: "From Telegram." },
  // the system lines of a dialogue
  "Диалог закрыт.": { ro: "Dialog închis.", en: "Dialogue closed." },
  "Диалог снова открыт.": { ro: "Dialogul a fost redeschis.", en: "Dialogue reopened." },
  "Клиенту показано сообщение о нерабочем времени.": { ro: "Clientului i s-a afișat mesajul despre programul nelucrător.", en: "The client was shown the out-of-hours message." },
  "Клиент продолжил диалог в Telegram.": { ro: "Clientul a continuat dialogul în Telegram.", en: "The client continued the dialogue in Telegram." },
  "Сообщение клиента не доставлено в группу.": { ro: "Mesajul clientului nu a fost livrat în grup.", en: "The client’s message was not delivered to the group." },
  "999.md не подтвердил доставку ответа. Проверьте чат в кабинете 999.md — повторно ответ автоматически не отправляется.": { ro: "999.md nu a confirmat livrarea răspunsului. Verificați chatul în cabinetul 999.md — răspunsul nu se retrimite automat.", en: "999.md did not confirm the reply’s delivery. Check the chat in the 999.md account — the reply is not resent automatically." },
  "Ответ не дошёл до чата 999.md. Проверьте в кабинете 999.md и при необходимости ответьте там.": { ro: "Răspunsul nu a ajuns în chatul 999.md. Verificați în cabinetul 999.md și, dacă e nevoie, răspundeți acolo.", en: "The reply did not reach the 999.md chat. Check the 999.md account and reply there if needed." },
  // names and labels the server gives records
  "Сотрудник": { ro: "Angajat", en: "Employee" }, "Администратор": { ro: "Administrator", en: "Administrator" },
  "создано сотрудником": { ro: "creat de angajat", en: "created by staff" }, "заявка": { ro: "cerere", en: "request" }, "форма записи": { ro: "formularul de programare", en: "booking form" }, "добавлено сотрудником": { ro: "adăugat de angajat", en: "added by staff" },
  "Нерабочий день": { ro: "Zi nelucrătoare", en: "Non-working day" }, "Отсутствие": { ro: "Absență", en: "Absence" },
  // the transport's notices (remote.ts)
  "Commercial Desk доступен участникам рабочей группы MEGAPARC Commercial в Telegram.": { ro: "Commercial Desk este disponibil membrilor grupului de lucru MEGAPARC Commercial din Telegram.", en: "Commercial Desk is available to members of the MEGAPARC Commercial work group in Telegram." },
  "Не удалось проверить доступ в Telegram. Повторите позже.": { ro: "Accesul în Telegram nu a putut fi verificat. Încercați mai târziu.", en: "Telegram access could not be checked. Try again later." },
  "Вам ещё не назначена роль. Когда администратор назначит её, обновите страницу.": { ro: "Încă nu vi s-a atribuit un rol. După ce administratorul îl atribuie, reîncărcați pagina.", en: "You do not have a role yet. Reload the page once an administrator assigns it." },
  "Ссылка для входа недействительна или уже использована. Запросите новую командой /desk у бота MEGAPARC.": { ro: "Linkul de autentificare nu este valabil sau a fost deja folosit. Cereți unul nou cu comanda /desk de la botul MEGAPARC.", en: "The sign-in link is invalid or already used. Request a new one with /desk from the MEGAPARC bot." },
  "Не удалось войти. Проверьте соединение и запросите новую ссылку.": { ro: "Autentificarea nu a reușit. Verificați conexiunea și cereți un link nou.", en: "Sign-in failed. Check the connection and request a new link." },
  "Сессия закончилась или доступ отключён. Запросите новую ссылку командой /desk.": { ro: "Sesiunea s-a încheiat sau accesul a fost dezactivat. Cereți un link nou cu comanda /desk.", en: "The session ended or access was turned off. Request a new link with /desk." },
  "Сервер не ответил — данные на экране могут быть неактуальны.": { ro: "Serverul nu a răspuns — datele de pe ecran pot fi neactualizate.", en: "The server did not answer — the data on screen may be out of date." },
  "Сессия закончилась. Войдите снова.": { ro: "Sesiunea s-a încheiat. Autentificați-vă din nou.", en: "The session ended. Sign in again." },
  "Диалог 999.md удаляется по запросу клиента: переписка и тема в группе будут удалены сервером.": { ro: "Dialogul 999.md se șterge la cererea clientului: corespondența și tema din grup vor fi șterse de server.", en: "The 999.md dialogue is being erased at the client’s request: the server erases the messages and the group topic." },
  // the demonstration's own journal (store.ts)
  "Клиент отправил запрос на просмотр.": { ro: "Clientul a trimis o cerere de vizionare.", en: "The client sent a viewing request." },
  "Просмотр подтверждён.": { ro: "Vizionarea a fost confirmată.", en: "The viewing was confirmed." },
  "Визит перенесён сотрудником.": { ro: "Vizita a fost mutată de un angajat.", en: "The visit was moved by an employee." },
  "Клиент попросил другое время — ждёт подтверждения.": { ro: "Clientul a cerut altă oră — așteaptă confirmare.", en: "The client asked for another time — awaiting confirmation." },
  "Клиент отменил запрос.": { ro: "Clientul a anulat cererea.", en: "The client cancelled the request." },
  "Связь записей подтверждена сотрудником.": { ro: "Legătura înregistrărilor a fost confirmată de un angajat.", en: "The record link was confirmed by an employee." },
  "Параметры расписания изменены.": { ro: "Parametrii programului au fost modificați.", en: "The schedule parameters were changed." },
};

type Rule = { re: RegExp; ro: (m: RegExpMatchArray) => string; en: (m: RegExpMatchArray) => string; ru?: (m: RegExpMatchArray) => string };
const both = (fn: (m: RegExpMatchArray, lang: Lx) => string) => ({ ro: (m: RegExpMatchArray) => fn(m, "ro"), en: (m: RegExpMatchArray) => fn(m, "en") });

const RULES: Rule[] = [
  // the commercial opportunities' journal lines (desk.ts / opportunities.ts): the codes become names in every language, Russian included;
  // the employee's own note after « — » is kept as written
  {
    re: /^Итог переговоров · ([a-z0-9-]+)(?: · ([^:]+?))?: ([a-z_]+)(?: \(([a-z_]+)\))?\.(?: — ([\s\S]+))?$/,
    ...both((m, l) => `${L(l, "Rezultatul negocierilor", "Negotiation outcome")} · ${where(m[1], m[2])}: ${OUTCOME_NAME[m[3]]?.[l] ?? m[3]}${m[4] ? ` (${REASON_NAME[m[4]]?.[l] ?? m[4]})` : ""}.${withNote(m[5])}`),
    ru: (m) => `Итог переговоров · ${where(m[1], m[2])}: ${OUTCOME_NAME[m[3]]?.ru ?? m[3]}${m[4] ? ` (${REASON_NAME[m[4]]?.ru ?? m[4]})` : ""}.${withNote(m[5])}`,
  },
  { re: /^Переговоры возобновлены · ([a-z0-9-]+)(?: · (.+?))?\.(?: — ([\s\S]+))?$/, ...both((m, l) => `${L(l, "Negocierile au fost reluate", "Negotiations reopened")} · ${where(m[1], m[2])}.${withNote(m[3])}`), ru: (m) => `Переговоры возобновлены · ${where(m[1], m[2])}.${withNote(m[3])}` },
  { re: /^Новая коммерческая возможность · ([a-z0-9-]+)(?: · (.+?))?\.(?: — ([\s\S]+))?$/, ...both((m, l) => `${L(l, "Oportunitate comercială nouă", "New commercial opportunity")} · ${where(m[1], m[2])}.${withNote(m[3])}`), ru: (m) => `Новая коммерческая возможность · ${where(m[1], m[2])}.${withNote(m[3])}` },
  { re: /^Коммерческая возможность изменена · ([a-z0-9-]+)(?: · (.+?))?\.(?: — ([\s\S]+))?$/, ...both((m, l) => `${L(l, "Oportunitatea comercială a fost modificată", "Commercial opportunity changed")} · ${where(m[1], m[2])}.${withNote(m[3])}`), ru: (m) => `Коммерческая возможность изменена · ${where(m[1], m[2])}.${withNote(m[3])}` },
  { re: /^Повторный контакт по отложенным переговорам · ([a-z0-9-]+)(?: · (.+?))?\.$/, ...both((m, l) => `${L(l, "Contact repetat privind negocierile amânate", "Follow-up on postponed negotiations")} · ${where(m[1], m[2])}.`), ru: (m) => `Повторный контакт по отложенным переговорам · ${where(m[1], m[2])}.` },
  // composites of the transport — the label and the reason are translated as parts; an unknown reason code stays as it is
  { re: /^Не выполнено: ([\s\S]+?) — ([\s\S]+)\.$/, ...both((m, l) => `${L(l, "Nu s-a efectuat", "Not done")}: ${part(m[1], l)} — ${reason(m[2], l)}.`), ru: (m) => `Не выполнено: ${m[1]} — ${reason(m[2], "ru")}.` },
  // Stage A — the step-up prompt's refusals: the reason is translated as a part
  { re: /^Код не отправлен: ([\s\S]+)\.$/, ...both((m, l) => `${L(l, "Codul nu a fost trimis", "The code was not sent")}: ${reason(m[1], l)}.`) },
  { re: /^Не подтверждено: ([\s\S]+)\.$/, ...both((m, l) => `${L(l, "Neconfirmat", "Not confirmed")}: ${reason(m[1], l)}.`) },
  { re: /^Данные клиента удалены; переписок удаляется: (.+)\.$/, ...both((m, l) => L(l, `Datele clientului au fost șterse; dialoguri în curs de ștergere: ${m[1]}.`, `The client’s data was erased; dialogues being erased: ${m[1]}.`)) },
  { re: /^Проводит просмотр: (.+) \(из Telegram\)$/, ...both((m, l) => L(l, `Conduce vizionarea: ${person(m[1], l)} (din Telegram)`, `Viewing conducted by: ${person(m[1], l)} (from Telegram)`)) },
  { re: /^Статус «(.+)» \(из Telegram\)\.$/, ...both((m, l) => `Status «${TALK[m[1]]?.[l] ?? m[1]}» (${L(l, "din Telegram", "from Telegram")}).`), ru: (m) => `Статус «${TALK[m[1]]?.ru ?? m[1]}» (из Telegram).` },
  { re: /^([\s\S]+) \(из Telegram\)$/, ...both((m, l) => `${serverText(m[1], l)} (${L(l, "din Telegram", "from Telegram")})`) },
  // the journal — visits
  { re: /^Визит создан сотрудником и подтверждён · (.+?)\. Проводит: (.+)\.$/, ...both((m, l) => L(l, `Vizită creată de angajat și confirmată · ${m[1]}. O conduce: ${person(m[2], l)}.`, `Visit created by staff and confirmed · ${m[1]}. Conducted by: ${person(m[2], l)}.`)) },
  { re: /^Визит создан сотрудником и подтверждён · (.+)$/, ...both((m, l) => L(l, `Vizită creată de angajat și confirmată · ${m[1]}`, `Visit created by staff and confirmed · ${m[1]}`)) },
  { re: /^Просмотр подтверждён · (.+)$/, ...both((m, l) => L(l, `Vizionare confirmată · ${m[1]}`, `Viewing confirmed · ${m[1]}`)) },
  { re: /^Запрос отклонён · (.+)$/, ...both((m, l) => L(l, `Cerere refuzată · ${m[1]}`, `Request declined · ${m[1]}`)) },
  { re: /^Визит отменён сотрудником · (.+)$/, ...both((m, l) => L(l, `Vizită anulată de angajat · ${m[1]}`, `Visit cancelled by staff · ${m[1]}`)) },
  { re: /^Визит перенесён сотрудником · (.+)$/, ...both((m, l) => L(l, `Vizită mutată de angajat · ${m[1]}`, `Visit moved by staff · ${m[1]}`)) },
  { re: /^Проводит просмотр: (.+) \(был: (.+)\)\.$/, ...both((m, l) => L(l, `Conduce vizionarea: ${person(m[1], l)} (înainte: ${person(m[2], l)}).`, `Viewing conducted by: ${person(m[1], l)} (was: ${person(m[2], l)}).`)) },
  { re: /^Назначен просмотр · (.+)$/, ...both((m, l) => L(l, `Vizionare programată · ${m[1]}`, `Viewing planned · ${m[1]}`)) },
  { re: /^Запрос на просмотр · (.+)$/, ...both((m, l) => L(l, `Cerere de vizionare · ${m[1]}`, `Viewing request · ${m[1]}`)) },
  // (the demonstration appends « — message» to these three)
  { re: /^Запрос отклонён([\s\S]*)$/, ...both((m, l) => `${L(l, "Cerere refuzată", "Request declined")}${m[1]}`) },
  { re: /^Визит отменён сотрудником([\s\S]*)$/, ...both((m, l) => `${L(l, "Vizită anulată de angajat", "Visit cancelled by staff")}${m[1]}`) },
  { re: /^Переговоры завершены без договора([\s\S]*)$/, ...both((m, l) => `${L(l, "Negocieri încheiate fără contract", "Negotiations closed without a lease")}${m[1]}`) },
  { re: /^Ответственный: (.+)\.$/, ...both((m, l) => `${L(l, "Responsabil", "Responsible")}: ${person(m[1], l)}.`) },
  // the journal — clients and negotiations
  { re: /^Этап переговоров: (.+)\.$/, ...both((m, l) => `${L(l, "Etapa negocierilor", "Negotiation stage")}: ${STAGE[m[1]]?.[l] ?? m[1]}.`), ru: (m) => `Этап переговоров: ${STAGE[m[1]]?.ru ?? m[1]}.` },
  { re: /^Этап: (.+)\.$/, ...both((m, l) => `${L(l, "Etapa", "Stage")}: ${Object.values(STAGE).find((s) => s.ru.toLowerCase() === m[1].toLowerCase())?.[l] ?? STAGE[m[1]]?.[l] ?? m[1]}.`) },
  { re: /^Следующее действие: ([\s\S]+)$/, ...both((m, l) => `${L(l, "Următoarea acțiune", "Next action")}: ${m[1]}`) },
  { re: /^(.+): ((?:отвечает за клиента|ведёт переговоры|ведёт чат|проводит просмотр)(?:, (?:отвечает за клиента|ведёт переговоры|ведёт чат|проводит просмотр))*)\.$/, ...both((m, l) => `${person(m[1], l)}: ${m[2].split(", ").map((d) => part(d, l)).join(", ")}.`) },
  { re: /^Отмечено сотрудником: коммерческое предложение передано клиенту вне Commercial Desk \((.+), (.+)\)\.$/, ...both((m, l) => L(l, `Marcat de angajat: oferta comercială a fost transmisă clientului în afara Commercial Desk (${part(m[1], l)}, ${m[2]}).`, `Marked by staff: the commercial offer was handed to the client outside Commercial Desk (${part(m[1], l)}, ${m[2]}).`)) },
  { re: /^Отмечено: коммерческое предложение передано клиенту вне кабинета \((.+)\)\.$/, ...both((m, l) => L(l, `Marcat: oferta comercială a fost transmisă clientului în afara cabinetului (${part(m[1], l)}).`, `Marked: the commercial offer was handed to the client outside the Desk (${part(m[1], l)}).`)) },
  { re: /^Ответственный за клиента: (.+)\.$/, ...both((m, l) => `${L(l, "Responsabil de client", "Client owner")}: ${person(m[1], l)}.`) },
  { re: /^Контакт совпал с другой карточкой \(по (.+)\)\. Записи не объединены — решение за сотрудником\.$/, ...both((m, l) => L(l, `Contactul coincide cu altă fișă (după ${m[1] === "телефону" ? "telefon" : m[1]}). Înregistrările nu au fost unite — decide angajatul.`, `The contact matches another card (by ${m[1] === "телефону" ? "phone" : m[1]}). The records were not merged — an employee decides.`)) },
  { re: /^Карточки объединены сотрудником: «(.+)» присоединена к этой карточке\.$/, ...both((m, l) => L(l, `Fișe unite de angajat: «${m[1]}» a fost atașată acestei fișe.`, `Cards merged by staff: “${m[1]}” was joined to this card.`)) },
  { re: /^Клиент передан: ([\s\S]+) → ([\s\S]+)$/, ...both((m, l) => `${L(l, "Client transferat", "Client transferred")}: ${person(m[1], l)} → ${m[2].replace(/^([^—]+?)( — [\s\S]*)?$/, (_, who: string, rest = "") => `${person(who.trim(), l)}${rest}`)}`) },
  // the journal — staff
  { re: /^Новый сотрудник «(.+)» — участник группы, ждёт роли от администратора\.$/, ...both((m, l) => L(l, `Angajat nou «${m[1]}» — membru al grupului, așteaptă rolul de la administrator.`, `New employee “${m[1]}” — a group member, waiting for a role from the administrator.`)) },
  { re: /^Добавлен сотрудник «(.+)»: (.+)\.$/, ...both((m, l) => L(l, `Angajat adăugat «${m[1]}»: ${roleList(m[2], l)}.`, `Employee added “${m[1]}”: ${roleList(m[2], l)}.`)), ru: (m) => `Добавлен сотрудник «${m[1]}»: ${roleList(m[2], "ru")}.` },
  { re: /^Сотрудник «(.+)»: (.+)\.$/, ...both((m, l) => L(l, `Angajatul «${m[1]}»: ${m[2].split("; ").map((c) => changeItem(c, l)).join("; ")}.`, `Employee “${m[1]}”: ${m[2].split("; ").map((c) => changeItem(c, l)).join("; ")}.`)), ru: (m) => `Сотрудник «${m[1]}»: ${m[2].split("; ").map((c) => changeItem(c, "ru")).join("; ")}.` },
  { re: /^Личные часы сотрудника «(.+)» изменены\.$/, ...both((m, l) => L(l, `Orele proprii ale angajatului «${m[1]}» au fost modificate.`, `Own hours of “${m[1]}” were changed.`)) },
  { re: /^Отсутствие сотрудника «(.+)»: (.+) — (.+)\.$/, ...both((m, l) => L(l, `Absența angajatului «${m[1]}»: ${m[2]} — ${m[3]}.`, `Absence of “${m[1]}”: ${m[2]} — ${m[3]}.`)) },
  { re: /^Отсутствие сотрудника «(.+)» снято\.$/, ...both((m, l) => L(l, `Absența angajatului «${m[1]}» a fost eliminată.`, `Absence of “${m[1]}” was removed.`)) },
  { re: /^Расписание сотрудника изменено: (.+)\.$/, ...both((m, l) => L(l, `Programul angajatului a fost modificat: ${m[1]}.`, `The employee’s schedule was changed: ${m[1]}.`)) },
  { re: /^Ответственность передана: ([\s\S]+) → ([\s\S]+?)\. ([\s\S]+)$/, ...both((m, l) => `${L(l, "Responsabilitate transferată", "Responsibility transferred")}: ${person(m[1], l)} → ${person(m[2], l)}. ${m[3].replace(/\.$/, "").split(/; ?/).map((c) => countItem(c, l)).join("; ")}.`) },
  // a fragment the server joins into the sentence above, and those of a staff change — translated in place when they stand alone
  { re: /^(?:клиентов|переговоров|диалогов|просмотров|не передано просмотров \(получатель занят\)|просмотров не передано \(получатель занят\)): .+$/, ...both((m, l) => countItem(m[0], l)) },
  { re: /^(?:роли|объекты): .+$/, ...both((m, l) => changeItem(m[0], l)), ru: (m) => changeItem(m[0], "ru") },
  // the journal — the schedule
  { re: /^Нерабочий день: (.+) · (.+)\.$/, ...both((m, l) => `${L(l, "Zi nelucrătoare", "Non-working day")}: ${m[1]} · ${EXACT[m[2]]?.[l] ?? m[2]}.`) },
  { re: /^Нерабочий день снят: (.+)\.$/, ...both((m, l) => `${L(l, "Zi nelucrătoare eliminată", "Non-working day removed")}: ${m[1]}.`) },
  { re: /^Время закрыто: ([\s\S]+)\.$/, ...both((m, l) => `${L(l, "Timp închis", "Time closed")}: ${m[1]}.`) },
  // the journal — dialogues
  { re: /^Диалог 999\.md (.+) удаляется по запросу клиента\.$/, ...both((m, l) => L(l, `Dialogul 999.md ${m[1]} se șterge la cererea clientului.`, `The 999.md dialogue ${m[1]} is being erased at the client’s request.`)) },
  { re: /^Обращение принято · диалог (.+)$/, ...both((m, l) => L(l, `Solicitare preluată · dialogul ${m[1]}`, `Enquiry accepted · dialogue ${m[1]}`)) },
  { re: /^Ответ клиенту · диалог (.+)$/, ...both((m, l) => L(l, `Răspuns clientului · dialogul ${m[1]}`, `Reply to the client · dialogue ${m[1]}`)) },
  { re: /^Оператор диалога (\S+): (.+?)(?: \(был: (.+)\))?\.$/, ...both((m, l) => `${L(l, "Operatorul dialogului", "Dialogue operator")} ${m[1]}: ${person(m[2], l)}${m[3] ? ` (${L(l, "înainte", "was")}: ${person(m[3], l)})` : ""}.`) },
  { re: /^Статус диалога (\S+): (.+)\.$/, ...both((m, l) => `${L(l, "Statusul dialogului", "Dialogue status")} ${m[1]}: ${TALK[m[2]]?.[l] ?? m[2]}.`), ru: (m) => `Статус диалога ${m[1]}: ${TALK[m[2]]?.ru ?? m[2]}.` },
  { re: /^Диалог (\S+) связан с карточкой клиента\.$/, ...both((m, l) => L(l, `Dialogul ${m[1]} a fost legat de fișa clientului.`, `Dialogue ${m[1]} was linked to the client card.`)) },
  // messages that are not text
  { re: /^Событие: ([\s\S]*)$/, ...both((m, l) => `${L(l, "Eveniment", "Event")}: ${m[1]}`) },
  { re: /^Файл: ([\s\S]*)$/, ...both((m, l) => `${L(l, "Fișier", "File")}: ${m[1]}`) },
];

/** where the coverage script may meet Russian that never reaches a Desk screen — each with its reason. Anything else must be translated. */
export const NOT_SHOWN: { match: string | RegExp; why: string }[] = [
  { match: /^(INSERT INTO|UPDATE) activity/, why: "a database statement; the Russian journal line inside it is translated as its own sentence" },
  { match: "Менеджер MEGAPARC", why: "the role name a client sees for every employee (OWNER MANAGER_NAME = role); the Desk shows the employee’s own name" },
  { match: "менеджер MEGAPARC", why: "the demonstration’s visitor-facing role name; the Desk shows the employee’s own name" },
  { match: /^Диалог с MEGAPARC продолжен в Telegram/, why: "sent to the visitor’s own Telegram in the visitor’s language" },
  { match: /^Чтобы написать MEGAPARC, откройте чат на сайте/, why: "sent to the visitor’s own Telegram in the visitor’s language" },
  { match: /^Ссылка устарела\. Откройте чат на сайте/, why: "sent to the visitor’s own Telegram in the visitor’s language" },
  { match: /^Этот тип сообщения не передаётся/, why: "sent to the visitor’s own Telegram in the visitor’s language" },
  { match: /^ \((?:был|ранее): \$\{…\}\)$/, why: "a fragment the demonstration appends to a sentence translated as a whole" },
  { match: /^(?:телефону|нет|никто|сотрудник|не назначен)$/, why: "a word only ever joined into a sentence translated as a whole; alone it could be a person’s own note" },
];

/** the server's (or the transport's) sentence in the interface language — a person's own text and an unknown sentence come back unchanged */
export function serverText(text: string, lang: Lang): string {
  if (!text) return text;
  if (lang === "ru") {
    for (const rule of RULES) if (rule.ru) { const m = text.match(rule.re); if (m) return rule.ru(m); }
    return text;
  }
  const exact = EXACT[text] ?? (FRAGMENT_ONLY.has(text) ? undefined : PART[text]);
  if (exact) return exact[lang];
  for (const rule of RULES) {
    const m = text.match(rule.re);
    if (m) return rule[lang](m);
  }
  return text;
}

/** a person's name as the server writes it when none is set («Сотрудник», «Администратор») — a real name stays as it is */
export const personName = (name: string, lang: Lang) => (lang === "ru" ? name : EXACT[name]?.[lang] ?? name);
