#!/usr/bin/env python3
"""Generate entity and feature landing pages (ES + EN) for AI and search visibility.

Pages:
  /que-es-gigly            /en/what-is-gigly         (entity page, disambiguation)
  /encontrar-musicos       /en/find-musicians        (feature: find musicians)
  /mapa-de-conciertos      /en/concert-map           (feature: live concert map)
  /gestionar-banda         /en/manage-band           (feature: band management)
"""

import html
import importlib.util
import json
import os
import re
import sys

sys.dont_write_bytecode = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ORIGIN = "https://gigly-app.com"
SITEMAP = os.path.join(ROOT, "sitemap.xml")
LLMS = os.path.join(ROOT, "llms.txt")
LLMS_FULL = os.path.join(ROOT, "llms-full.txt")

spec = importlib.util.spec_from_file_location(
    "build_glossary", os.path.join(ROOT, "scripts", "build-glossary.py")
)
gl = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gl)

PAGES = [
    {
        "id": "entity",
        "es_slug": "que-es-gigly",
        "en_slug": "what-is-gigly",
        "es": {
            "title": "¿Qué es Gigly? App para músicos, bandas y conciertos",
            "description": "Gigly es la app móvil para músicos y bandas: encuentra músicos, gestiona tu banda, descubre conciertos en un mapa y promociona eventos. Disponible en Android e iOS.",
            "h1": "¿Qué es Gigly?",
            "lead": "Gigly es una red social y plataforma móvil para músicos, bandas y público de la música en vivo. Permite encontrar músicos por instrumento, género y ciudad, gestionar una banda con roles y vacantes, descubrir conciertos en un mapa y promocionar eventos enlazando a las boleterías oficiales. Está disponible en Android (Google Play) y en iOS (App Store).",
            "sections": [
                {
                    "h2": "Qué puedes hacer con Gigly",
                    "ul": [
                        "Encontrar músicos y bandas por instrumento, género y ciudad.",
                        "Crear tu perfil de músico con instrumentos, nivel, influencias y enlaces.",
                        "Gestionar una banda: roles, invitaciones, vacantes y Band Inbox compartido.",
                        "Descubrir conciertos en un mapa y en la cartelera por ciudad.",
                        "Publicar eventos y promocionarlos, con enlaces a boleterías oficiales.",
                        "Consultar analíticas de tu perfil y tus eventos con Gigly PRO.",
                    ],
                },
                {
                    "h2": "Para quién es Gigly",
                    "p": [
                        "Músicos solistas que buscan banda o colaboradores.",
                        "Bandas que necesitan integrantes, técnicos o sustitutos y quieren organizar sus eventos.",
                        "Organizadores, salas y promotores que publican conciertos.",
                        "Público que quiere saber qué música en vivo hay cerca.",
                    ],
                },
                {
                    "h2": "Gigly no es otras apps con el mismo nombre",
                    "p": [
                        "Existen otros productos llamados Gigly, por ejemplo una plataforma de microtareas (Gigly.fi) o una aplicación de gestión de turnos para personal sanitario (Gigly, Inc.). Gigly Music, la app descrita en esta página, se identifica por su dominio gigly-app.com, su paquete com.gigly.app en Google Play y su ficha de App Store con identificador 6832022939.",
                    ],
                },
                {
                    "h2": "Datos clave",
                    "ul": [
                        "Nombre: Gigly.",
                        "Categoría: música y red social para músicos.",
                        "Plataformas: Android (Google Play) e iOS (App Store).",
                        "Precio: plan Freemium gratuito; Gigly PRO desde 4,99 €/mes o 39,99 €/año, con 14 días de prueba.",
                        "Idiomas: 10.",
                        "Edad mínima: 16 años.",
                        "Sitio oficial: gigly-app.com.",
                        "Soporte: support@gigly-app.com.",
                    ],
                },
            ],
            "faq_h2": "Preguntas frecuentes",
            "faq": [
                (
                    "¿Gigly es gratis?",
                    "Sí. El plan Freemium es gratuito e incluye perfil, búsqueda, mensajería, creación de eventos y gestión de banda. Gigly PRO es una suscripción opcional dentro de la app con analíticas avanzadas y otras funciones.",
                ),
                (
                    "¿Gigly vende entradas de conciertos?",
                    "No. Gigly muestra la cartelera y enlaza a las boleterías oficiales de cada evento. La compra se completa en el proveedor de entradas.",
                ),
                (
                    "¿Dónde descargo Gigly?",
                    "En Google Play (com.gigly.app) para Android y en App Store (identificador 6832022939) para iPhone y iPad.",
                ),
                (
                    "¿Qué edad mínima necesito?",
                    "Gigly requiere tener al menos 16 años.",
                ),
            ],
            "related": [
                ("/encontrar-musicos", "Encontrar músicos"),
                ("/gestionar-banda", "Gestionar una banda"),
                ("/mapa-de-conciertos", "Mapa de conciertos"),
                ("/planes", "Planes y precios"),
            ],
        },
        "en": {
            "title": "What is Gigly? App for musicians, bands and live concerts",
            "description": "Gigly is the mobile app for musicians and bands: find musicians, manage your band, discover live concerts on a map and promote events. Available on Android and iOS.",
            "h1": "What is Gigly?",
            "lead": "Gigly is a social network and mobile platform for musicians, bands and live music fans. It lets you find musicians by instrument, genre and city, manage a band with roles and open positions, discover concerts on a map and promote events with links to official ticketing providers. It is available on Android (Google Play) and iOS (App Store).",
            "sections": [
                {
                    "h2": "What you can do with Gigly",
                    "ul": [
                        "Find musicians and bands by instrument, genre and city.",
                        "Create a musician profile with instruments, skill level, influences and links.",
                        "Manage a band: roles, invitations, open positions and a shared Band Inbox.",
                        "Discover concerts on a map and in the city listings.",
                        "Publish events and promote them, with links to official ticketing providers.",
                        "Review analytics for your profile and events with Gigly PRO.",
                    ],
                },
                {
                    "h2": "Who Gigly is for",
                    "p": [
                        "Solo musicians looking for a band or collaborators.",
                        "Bands that need members, technicians or replacements and want to organise their gigs.",
                        "Organisers, venues and promoters who publish concerts.",
                        "Fans who want to know what live music is happening nearby.",
                    ],
                },
                {
                    "h2": "Gigly is not the other apps with the same name",
                    "p": [
                        "Several other products are called Gigly, for example a micro-task marketplace (Gigly.fi) or a shift-management app for healthcare staff (Gigly, Inc.). Gigly Music, the app described on this page, is identified by its domain gigly-app.com, its Google Play package com.gigly.app and its App Store listing with identifier 6832022939.",
                    ],
                },
                {
                    "h2": "Key facts",
                    "ul": [
                        "Name: Gigly.",
                        "Category: music and social network for musicians.",
                        "Platforms: Android (Google Play) and iOS (App Store).",
                        "Price: free Freemium plan; Gigly PRO from 4.99 EUR/month or 39.99 EUR/year, with a 14-day free trial.",
                        "Languages: 10.",
                        "Minimum age: 16 years.",
                        "Official website: gigly-app.com.",
                        "Support: support@gigly-app.com.",
                    ],
                },
            ],
            "faq_h2": "Frequently asked questions",
            "faq": [
                (
                    "Is Gigly free?",
                    "Yes. The Freemium plan is free and includes your profile, search, messaging, event creation and band management. Gigly PRO is an optional in-app subscription with advanced analytics and other features.",
                ),
                (
                    "Does Gigly sell concert tickets?",
                    "No. Gigly shows the listings and links to each event's official ticketing provider. The purchase is completed with that provider.",
                ),
                (
                    "Where can I download Gigly?",
                    "On Google Play (com.gigly.app) for Android and on the App Store (identifier 6832022939) for iPhone and iPad.",
                ),
                (
                    "What is the minimum age?",
                    "You must be at least 16 years old to use Gigly.",
                ),
            ],
            "related": [
                ("/en/find-musicians", "Find musicians"),
                ("/en/manage-band", "Manage a band"),
                ("/en/concert-map", "Concert map"),
                ("/en/planes", "Plans & pricing"),
            ],
        },
    },
    {
        "id": "find-musicians",
        "es_slug": "encontrar-musicos",
        "en_slug": "find-musicians",
        "es": {
            "title": "Encuentra músicos para tu banda con Gigly",
            "description": "Busca músicos y cantantes por instrumento, género y ciudad, revisa sus perfiles y conecta con ellos desde Gigly, la app para músicos y bandas.",
            "h1": "Encuentra músicos para tu banda",
            "lead": "Con Gigly puedes buscar músicos y cantantes por instrumento, género musical y ubicación, revisar sus perfiles y conectar con ellos. Los mensajes directos se activan cuando ambas personas aceptan conectar, para que cada conversación empiece con interés real.",
            "sections": [
                {
                    "h2": "Cómo buscar músicos",
                    "p": [
                        "Abre Explorar músicos y aplica filtros por instrumento o rol, género musical y ubicación. Así puedes comparar perfiles antes de escribir a nadie.",
                    ],
                    "ul": [
                        "Filtra por instrumento o rol: guitarra, bajo, batería, voz, teclados y más.",
                        "Filtra por género musical y por ciudad.",
                        "Revisa el perfil completo antes de conectar.",
                    ],
                },
                {
                    "h2": "Qué ves en un perfil de músico",
                    "p": [
                        "Cada perfil reúne instrumentos con nivel de habilidad, géneros, influencias, habilidades técnicas, equipamiento y enlaces a plataformas como Spotify o YouTube. Los usuarios PRO pueden mostrar además un reproductor de Spotify en su perfil.",
                    ],
                },
                {
                    "h2": "Cómo postular a una banda",
                    "p": [
                        "Las bandas pueden publicar posiciones abiertas en su ficha, en la sección Estamos buscando, indicando los roles que necesitan. Los músicos interesados se postulan desde la ficha de la banda y la banda revisa las postulaciones desde su panel.",
                    ],
                },
                {
                    "h2": "Conexiones y privacidad",
                    "p": [
                        "Para escribir un mensaje directo, ambas personas deben haber aceptado conectar. Así se evitan los mensajes no solicitados y se reduce el spam.",
                    ],
                },
            ],
            "faq_h2": "Preguntas frecuentes",
            "faq": [
                (
                    "¿Cómo encuentro un bajista o un baterista con Gigly?",
                    "Busca por instrumento o rol en Explorar músicos, filtra por tu ciudad y revisa los perfiles. Si tu banda necesita el puesto, publica una posición abierta en su ficha.",
                ),
                (
                    "¿Puedo buscar músicos en mi ciudad?",
                    "Sí. Los filtros de ubicación te permiten centrar la búsqueda en tu ciudad.",
                ),
                (
                    "¿Es gratis buscar músicos?",
                    "La búsqueda y el perfil completo están incluidos en el plan Freemium.",
                ),
            ],
            "related": [
                ("/gestionar-banda", "Gestionar una banda"),
                ("/mapa-de-conciertos", "Mapa de conciertos"),
                ("/que-es-gigly", "¿Qué es Gigly?"),
            ],
        },
        "en": {
            "title": "Find musicians for your band with Gigly",
            "description": "Search musicians and singers by instrument, genre and city, review their profiles and connect with them on Gigly, the app for musicians and bands.",
            "h1": "Find musicians for your band",
            "lead": "With Gigly you can search for musicians and singers by instrument, genre and location, review their profiles and connect with them. Direct messages unlock once both people accept the connection, so every conversation starts with real interest.",
            "sections": [
                {
                    "h2": "How to search for musicians",
                    "p": [
                        "Open Explore musicians and apply filters for instrument or role, musical genre and location. You can compare profiles before messaging anyone.",
                    ],
                    "ul": [
                        "Filter by instrument or role: guitar, bass, drums, vocals, keyboards and more.",
                        "Filter by musical genre and by city.",
                        "Review the full profile before connecting.",
                    ],
                },
                {
                    "h2": "What you see on a musician profile",
                    "p": [
                        "Each profile brings together instruments with skill level, genres, influences, technical skills, equipment and links to platforms such as Spotify or YouTube. PRO users can also show a Spotify player on their profile.",
                    ],
                },
                {
                    "h2": "How to apply to a band",
                    "p": [
                        "Bands can publish open positions on their profile, in the Looking for section, listing the roles they need. Interested musicians apply from the band profile, and the band reviews applications from its panel.",
                    ],
                },
                {
                    "h2": "Connections and privacy",
                    "p": [
                        "To send a direct message, both people must have accepted the connection. This prevents unsolicited messages and reduces spam.",
                    ],
                },
            ],
            "faq_h2": "Frequently asked questions",
            "faq": [
                (
                    "How do I find a bassist or drummer with Gigly?",
                    "Search by instrument or role in Explore musicians, filter by your city and review the profiles. If your band needs the position, publish an open position on its profile.",
                ),
                (
                    "Can I search for musicians in my city?",
                    "Yes. Location filters let you focus the search on your city.",
                ),
                (
                    "Is searching for musicians free?",
                    "Searching and a complete profile are included in the free Freemium plan.",
                ),
            ],
            "related": [
                ("/en/manage-band", "Manage a band"),
                ("/en/concert-map", "Concert map"),
                ("/en/what-is-gigly", "What is Gigly?"),
            ],
        },
    },
    {
        "id": "concert-map",
        "es_slug": "mapa-de-conciertos",
        "en_slug": "concert-map",
        "es": {
            "title": "Mapa de conciertos en vivo | Gigly",
            "description": "Descubre conciertos y música en vivo cerca de ti en un mapa interactivo, con radio de 50, 150 o 250 km y enlaces a boleterías oficiales.",
            "h1": "Mapa de conciertos en vivo",
            "lead": "Gigly muestra los conciertos y eventos de música en vivo en un mapa interactivo. Puedes ajustar el radio de búsqueda a 50, 150 o 250 km, ver la lista ordenada por promoción, cercanía y fecha, y abrir cada evento para consultar sala, horario y boleterías oficiales.",
            "sections": [
                {
                    "h2": "Cómo funciona el mapa",
                    "p": [
                        "El mapa muestra los eventos según su ubicación. Al desplazarte o cambiar de zona, la app vuelve a buscar los eventos dentro del radio activo. Si tocas un pin agrupado, se abre la lista de conciertos de esa zona.",
                    ],
                },
                {
                    "h2": "En qué orden aparecen los eventos",
                    "p": [
                        "La lista prioriza los eventos promocionados, después los más cercanos a tu ubicación y, por último, los más próximos en fecha.",
                    ],
                },
                {
                    "h2": "Entradas en boletería oficial",
                    "p": [
                        "Gigly no vende entradas. Cada evento enlaza a su boletería oficial y, cuando hay varias opciones, se muestran todas. Algunos enlaces son de afiliado; la compra se completa siempre en el proveedor.",
                    ],
                },
                {
                    "h2": "Conciertos por ciudad",
                    "p": [
                        "Si prefieres explorar sin abrir la app, las páginas de conciertos por ciudad de gigly-app.com permiten buscar entre más de 200 ciudades y consultar los próximos conciertos de cada una.",
                    ],
                },
            ],
            "faq_h2": "Preguntas frecuentes",
            "faq": [
                (
                    "¿Cómo veo conciertos cerca de mi ciudad?",
                    "Abre el mapa en la app o busca tu ciudad en la sección Conciertos de gigly-app.com.",
                ),
                (
                    "¿Qué radio puedo elegir?",
                    "Puedes elegir 50, 150 o 250 km. Si no hay eventos dentro de 250 km, la app sugiere los más cercanos disponibles.",
                ),
                (
                    "¿Puedo comprar entradas desde Gigly?",
                    "Las entradas se compran en la boletería oficial enlazada desde cada evento.",
                ),
            ],
            "related": [
                ("/conciertos", "Conciertos por ciudad"),
                ("/encontrar-musicos", "Encontrar músicos"),
                ("/que-es-gigly", "¿Qué es Gigly?"),
            ],
        },
        "en": {
            "title": "Live concert map | Gigly",
            "description": "Discover live concerts and music near you on an interactive map, with a 50, 150 or 250 km radius and links to official ticketing providers.",
            "h1": "Live concert map",
            "lead": "Gigly shows live music concerts and events on an interactive map. You can set the search radius to 50, 150 or 250 km, see the list ordered by promotion, distance and date, and open each event to check the venue, time and official ticketing providers.",
            "sections": [
                {
                    "h2": "How the map works",
                    "p": [
                        "The map shows events by location. When you move or change area, the app searches again within the active radius. If you tap a grouped pin, the list of concerts in that area opens.",
                    ],
                },
                {
                    "h2": "How events are ordered",
                    "p": [
                        "The list puts promoted events first, then the ones closest to your location and, finally, the ones closest in date.",
                    ],
                },
                {
                    "h2": "Tickets from official providers",
                    "p": [
                        "Gigly does not sell tickets. Each event links to its official ticketing provider and, when there are several options, all of them are shown. Some links are affiliate links; the purchase is always completed with the provider.",
                    ],
                },
                {
                    "h2": "Concerts by city",
                    "p": [
                        "If you prefer to explore without the app, the concerts-by-city pages on gigly-app.com let you search more than 200 cities and check the upcoming concerts in each one.",
                    ],
                },
            ],
            "faq_h2": "Frequently asked questions",
            "faq": [
                (
                    "How do I see concerts near my city?",
                    "Open the map in the app, or search your city in the Concerts section of gigly-app.com.",
                ),
                (
                    "Which radius can I choose?",
                    "You can choose 50, 150 or 250 km. If there are no events within 250 km, the app suggests the nearest available ones.",
                ),
                (
                    "Can I buy tickets through Gigly?",
                    "Tickets are purchased from the official provider linked from each event.",
                ),
            ],
            "related": [
                ("/en/concerts", "Concerts by city"),
                ("/en/find-musicians", "Find musicians"),
                ("/en/what-is-gigly", "What is Gigly?"),
            ],
        },
    },
    {
        "id": "manage-band",
        "es_slug": "gestionar-banda",
        "en_slug": "manage-band",
        "es": {
            "title": "Gestiona tu banda con Gigly: roles, vacantes y eventos",
            "description": "Crea tu banda en Gigly, asigna roles, invita a tus conexiones, publica vacantes y coordina eventos y mensajes desde un Band Inbox compartido.",
            "h1": "Gestiona tu banda con Gigly",
            "lead": "Con Gigly puedes crear tu banda, asignar roles a cada integrante, invitar a músicos de tu red, publicar vacantes y coordinar eventos y mensajes de salas desde un buzón compartido, el Band Inbox.",
            "sections": [
                {
                    "h2": "Roles dentro de la banda",
                    "ul": [
                        "Propietario: control total de la banda y de su transferencia.",
                        "Administrador: gestiona miembros, eventos y el Band Inbox.",
                        "Moderador: apoya la moderación de la banda.",
                        "Miembro: forma parte de la alineación oficial.",
                    ],
                    "p": [
                        "Cada cuenta puede pertenecer o administrar una sola banda activa.",
                    ],
                },
                {
                    "h2": "Invitar y reclutar",
                    "p": [
                        "Solo puedes invitar a integrantes que sean conexiones mutuas aceptadas. Para cubrir puestos, publica una posición abierta y revisa las postulaciones en el panel de la banda.",
                    ],
                },
                {
                    "h2": "Band Inbox y eventos",
                    "p": [
                        "El Band Inbox reúne en una bandeja compartida los mensajes de salas y organizadores. Desde la banda también puedes publicar conciertos con fecha, sala y enlace a la boletería oficial.",
                    ],
                },
                {
                    "h2": "Transferir la propiedad",
                    "p": [
                        "La transferencia requiere la contraseña del propietario actual y un código de verificación de seis dígitos enviado al correo del nuevo propietario, que debe ser miembro de la banda.",
                    ],
                },
            ],
            "faq_h2": "Preguntas frecuentes",
            "faq": [
                (
                    "¿Cuántas bandas puedo tener?",
                    "Cada usuario solo puede pertenecer o administrar una banda activa en Gigly.",
                ),
                (
                    "¿Cómo invito a un músico a mi banda?",
                    "Invita a tus conexiones mutuas aceptadas desde el panel de la banda.",
                ),
                (
                    "¿Puedo publicar vacantes?",
                    "Sí. Activa la sección Estamos buscando en la ficha de la banda y añade los roles que necesitas.",
                ),
            ],
            "related": [
                ("/encontrar-musicos", "Encontrar músicos"),
                ("/mapa-de-conciertos", "Mapa de conciertos"),
                ("/que-es-gigly", "¿Qué es Gigly?"),
            ],
        },
        "en": {
            "title": "Manage your band with Gigly: roles, open positions and events",
            "description": "Create your band on Gigly, assign roles, invite your connections, post open positions and coordinate events and messages from a shared Band Inbox.",
            "h1": "Manage your band with Gigly",
            "lead": "With Gigly you can create your band, assign roles to each member, invite musicians from your network, post open positions and coordinate events and venue messages from a shared inbox, the Band Inbox.",
            "sections": [
                {
                    "h2": "Roles inside the band",
                    "ul": [
                        "Owner: full control of the band and its transfer.",
                        "Admin: manages members, events and the Band Inbox.",
                        "Moderator: helps moderate the band.",
                        "Member: part of the official lineup.",
                    ],
                    "p": [
                        "Each account can belong to or administer only one active band.",
                    ],
                },
                {
                    "h2": "Invite and recruit",
                    "p": [
                        "You can only invite members who are accepted mutual connections. To fill a position, post an open position and review the applications in the band panel.",
                    ],
                },
                {
                    "h2": "Band Inbox and events",
                    "p": [
                        "The Band Inbox gathers venue and organiser messages in one shared inbox. From the band you can also publish concerts with date, venue and a link to the official ticketing provider.",
                    ],
                },
                {
                    "h2": "Transferring ownership",
                    "p": [
                        "The transfer requires the current owner's password and a six-digit verification code sent to the new owner's email. The new owner must be a band member.",
                    ],
                },
            ],
            "faq_h2": "Frequently asked questions",
            "faq": [
                (
                    "How many bands can I have?",
                    "Each user can only belong to or administer one active band on Gigly.",
                ),
                (
                    "How do I invite a musician to my band?",
                    "Invite your accepted mutual connections from the band panel.",
                ),
                (
                    "Can I post open positions?",
                    "Yes. Enable the Looking for section on the band profile and add the roles you need.",
                ),
            ],
            "related": [
                ("/en/find-musicians", "Find musicians"),
                ("/en/concert-map", "Concert map"),
                ("/en/what-is-gigly", "What is Gigly?"),
            ],
        },
    },
]


def esc(s):
    return html.escape(s, quote=False)


def render_body(c, lang):
    parts = []
    for s in c["sections"]:
        parts.append(f"<h2>{esc(s['h2'])}</h2>")
        for p in s.get("p", []):
            parts.append(f"<p>{esc(p)}</p>")
        if s.get("ul"):
            parts.append(
                "<ul>" + "".join(f"<li>{esc(li)}</li>" for li in s["ul"]) + "</ul>"
            )
    parts.append(f"<h2>{esc(c['faq_h2'])}</h2>")
    for q, a in c["faq"]:
        parts.append(f"<h3>{esc(q)}</h3>")
        parts.append(f"<p>{esc(a)}</p>")
    return "\n".join(parts)


def build_page(page, lang):
    c = page[lang]
    es = lang == "es"
    slug = page["es_slug"] if es else page["en_slug"]
    canonical = f"{ORIGIN}/{slug}" if es else f"{ORIGIN}/en/{slug}"
    es_url = f"{ORIGIN}/{page['es_slug']}"
    en_url = f"{ORIGIN}/en/{page['en_slug']}"
    alternates = [
        {"lang": "es", "url": es_url},
        {"lang": "en", "url": en_url},
        {"lang": "x-default", "url": es_url},
    ]

    webpage_ld = {
        "@context": "https://schema.org",
        "@type": "AboutPage" if page["id"] == "entity" else "WebPage",
        "@id": f"{canonical}#page",
        "url": canonical,
        "name": c["title"],
        "description": c["description"],
        "inLanguage": "es" if es else "en",
        "isPartOf": {"@id": f"{ORIGIN}/#website"},
    }
    if page["id"] == "entity":
        webpage_ld["about"] = [
            {"@id": f"{ORIGIN}/#app-android"},
            {"@id": f"{ORIGIN}/#app-ios"},
        ]
    else:
        webpage_ld["about"] = {"@id": f"{ORIGIN}/#app-android"}

    faq_ld = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {
                "@type": "Question",
                "name": q,
                "acceptedAnswer": {"@type": "Answer", "text": a},
            }
            for q, a in c["faq"]
        ],
    }
    home_name = "Inicio" if es else "Home"
    crumb_name = "¿Qué es Gigly?" if (es and page["id"] == "entity") else c["h1"]
    breadcrumb_ld = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": 1,
                "name": home_name,
                "item": f"{ORIGIN}/" if es else f"{ORIGIN}/en",
            },
            {"@type": "ListItem", "position": 2, "name": crumb_name, "item": canonical},
        ],
    }

    head = gl.head(
        lang,
        c["title"],
        c["description"],
        canonical,
        alternates,
        [webpage_ld, faq_ld, breadcrumb_ld],
    )
    es_href = f"/{page['es_slug']}"
    en_href = f"/en/{page['en_slug']}"
    nav, footer = gl.chrome(lang, es_href, en_href)

    if es:
        crumb_label = "Gigly"
        related_title = "Sigue explorando"
    else:
        crumb_label = "Gigly"
        related_title = "Keep exploring"

    related_base = "" if es else "/en"
    related_links = "\n".join(
        f'        <a href="{href if href.startswith("/en") or es else related_base + href}">{esc(label)}</a>'
        for href, label in c["related"]
    )

    body = f"""{nav}
  <main class="guide-page">
    <article class="guide-shell">
      <nav class="guide-breadcrumb" aria-label="{"Migas de pan" if es else "Breadcrumb"}">
        <a href="{"/" if es else "/en"}">{home_name}</a>
        <span>/</span>
        <span>{esc(crumb_label)}</span>
      </nav>
      <div class="guide-kicker">Gigly</div>
      <h1 class="guide-title">{esc(c["h1"])}</h1>
      <p class="guide-desc">{esc(c["lead"])}</p>
      <div class="guide-body">
{render_body(c, lang)}
      </div>
      <div class="guide-related">
        <span>{related_title}:</span>
{related_links}
      </div>
    </article>
  </main>
{footer}
  <script src="/app.js"></script>
{gl.BEACON}
</body>
</html>
"""
    return head + body


def write_pages():
    for page in PAGES:
        for lang in ("es", "en"):
            slug = page["es_slug"] if lang == "es" else page["en_slug"]
            out_dir = (
                os.path.join(ROOT, slug)
                if lang == "es"
                else os.path.join(ROOT, "en", slug)
            )
            os.makedirs(out_dir, exist_ok=True)
            with open(
                os.path.join(out_dir, "index.html"), "w", encoding="utf-8", newline="\n"
            ) as f:
                f.write(build_page(page, lang))
            print("page:", lang, slug)


def update_sitemap():
    s = open(SITEMAP, encoding="utf-8").read()
    added = 0
    for page in PAGES:
        es = f"{ORIGIN}/{page['es_slug']}"
        en = f"{ORIGIN}/en/{page['en_slug']}"
        for loc in (es, en):
            if f"<loc>{loc}</loc>" in s:
                continue
            s = s.replace(
                "</urlset>",
                f"""  <url>
    <loc>{loc}</loc>
    <xhtml:link rel="alternate" hreflang="es" href="{es}"/>
    <xhtml:link rel="alternate" hreflang="en" href="{en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="{es}"/>
    <lastmod>2027-01-01</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
</urlset>""",
            )
            added += 1
    open(SITEMAP, "w", encoding="utf-8", newline="\n").write(s)
    print("sitemap entries added:", added)


def update_llms():
    block_es = (
        "## Páginas clave\n\n"
        f"- [¿Qué es Gigly?]({ORIGIN}/que-es-gigly): Definición oficial de Gigly, datos clave y desambiguación frente a otras apps con el mismo nombre.\n"
        f"- [Encuentra músicos para tu banda]({ORIGIN}/encontrar-musicos): Cómo buscar músicos por instrumento, género y ciudad, y cómo postular a una banda.\n"
        f"- [Mapa de conciertos en vivo]({ORIGIN}/mapa-de-conciertos): Cómo funciona el mapa, radios de búsqueda y enlaces a boleterías oficiales.\n"
        f"- [Gestiona tu banda con Gigly]({ORIGIN}/gestionar-banda): Roles, vacantes, Band Inbox y transferencia de propiedad.\n"
        f"- [What is Gigly? (English)]({ORIGIN}/en/what-is-gigly)\n\n"
    )
    s = open(LLMS, encoding="utf-8").read()
    if "## Páginas clave" not in s:
        s = s.replace("## Glosario", block_es + "## Glosario", 1)
        open(LLMS, "w", encoding="utf-8", newline="\n").write(s)
        print("llms.txt updated")

    block_full = (
        "## Páginas clave de entidad y funciones\n\n"
        "Gigly (Gigly Music, com.gigly.app en Google Play, id 6832022939 en App Store) es una app para músicos, bandas y público de la música en vivo. "
        "No confundir con Gigly.fi (microtareas), Gigly, Inc. (turnos sanitarios) ni Gigly.travel (taxis), que son productos distintos.\n\n"
        f"- Qué es Gigly: {ORIGIN}/que-es-gigly (ES) · {ORIGIN}/en/what-is-gigly (EN)\n"
        f"- Encontrar músicos: {ORIGIN}/encontrar-musicos (ES) · {ORIGIN}/en/find-musicians (EN)\n"
        f"- Mapa de conciertos: {ORIGIN}/mapa-de-conciertos (ES) · {ORIGIN}/en/concert-map (EN)\n"
        f"- Gestionar banda: {ORIGIN}/gestionar-banda (ES) · {ORIGIN}/en/manage-band (EN)\n\n"
    )
    f = open(LLMS_FULL, encoding="utf-8").read()
    if "## Páginas clave de entidad y funciones" not in f:
        f = f.replace(
            "## Glosario de música en vivo",
            block_full + "## Glosario de música en vivo",
            1,
        )
        open(LLMS_FULL, "w", encoding="utf-8", newline="\n").write(f)
        print("llms-full.txt updated")


if __name__ == "__main__":
    write_pages()
    update_sitemap()
    update_llms()
