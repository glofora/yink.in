import React, { useMemo, useRef, useState } from 'react';
import {
    ComposableMap,
    Geographies,
    Geography,
    ZoomableGroup,
} from 'react-simple-maps';
import { ZoomIn, ZoomOut, RotateCcw, Globe } from 'lucide-react';
import { CountryFlag } from '@/components/country-flag';

// Natural Earth 110m countries TopoJSON
const GEO_URL =
    'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

export interface CountryClickData {
    code: string;
    name: string;
    count: number;
    percentage: number;
}

interface WorldMapProps {
    countries: CountryClickData[];
    totalClicks: number;
    unitLabel?: string;
}

interface HoverGeoInfo {
    name: string;
    code: string;
    count: number;
    percentage: number;
    x: number;
    y: number;
}

// Comprehensive ISO-3166-1 alpha-2 -> ISO-3166-1 numeric mapping matching world-atlas 110m IDs
const ISO2_TO_NUMERIC: Record<string, string> = {
    AF: '004',
    AL: '008',
    DZ: '012',
    AS: '016',
    AD: '020',
    AO: '024',
    AQ: '010',
    AG: '028',
    AR: '032',
    AM: '051',
    AU: '036',
    AT: '040',
    AZ: '031',
    BS: '044',
    BH: '048',
    BD: '050',
    BB: '052',
    BY: '112',
    BE: '056',
    BZ: '084',
    BJ: '204',
    BT: '064',
    BO: '068',
    BA: '070',
    BW: '072',
    BR: '076',
    BN: '096',
    BG: '100',
    BF: '854',
    BI: '108',
    CV: '132',
    KH: '116',
    CM: '120',
    CA: '124',
    CF: '140',
    TD: '148',
    CL: '152',
    CN: '156',
    CO: '170',
    KM: '174',
    CG: '178',
    CD: '180',
    CR: '188',
    CI: '384',
    HR: '191',
    CU: '192',
    CY: '196',
    CZ: '203',
    DK: '208',
    DJ: '262',
    DM: '212',
    DO: '214',
    EC: '218',
    EG: '818',
    SV: '222',
    GQ: '226',
    ER: '232',
    EE: '233',
    SZ: '748',
    ET: '231',
    FJ: '242',
    FI: '246',
    FR: '250',
    GA: '266',
    GM: '270',
    GE: '268',
    DE: '276',
    GH: '288',
    GR: '300',
    GL: '304',
    GD: '308',
    GT: '320',
    GN: '324',
    GW: '624',
    GY: '328',
    HT: '332',
    HN: '340',
    HK: '344',
    HU: '348',
    IS: '352',
    IN: '356',
    ID: '360',
    IR: '364',
    IQ: '368',
    IE: '372',
    IL: '376',
    IT: '380',
    JM: '388',
    JP: '392',
    JO: '400',
    KZ: '398',
    KE: '404',
    KI: '296',
    KP: '408',
    KR: '410',
    KW: '414',
    KG: '417',
    LA: '418',
    LV: '428',
    LB: '422',
    LS: '426',
    LR: '430',
    LY: '434',
    LI: '438',
    LT: '440',
    LU: '442',
    MO: '446',
    MG: '450',
    MW: '454',
    MY: '458',
    MV: '462',
    ML: '466',
    MT: '470',
    MH: '584',
    MR: '478',
    MU: '480',
    MX: '484',
    FM: '583',
    MD: '498',
    MC: '492',
    MN: '496',
    ME: '499',
    MA: '504',
    MZ: '508',
    MM: '104',
    NA: '516',
    NR: '520',
    NP: '524',
    NL: '528',
    NC: '540',
    NZ: '554',
    NI: '558',
    NE: '562',
    NG: '566',
    MK: '807',
    NO: '578',
    OM: '512',
    PK: '586',
    PW: '585',
    PS: '275',
    PA: '591',
    PG: '598',
    PY: '600',
    PE: '604',
    PH: '608',
    PL: '616',
    PT: '620',
    PR: '630',
    QA: '634',
    RO: '642',
    RU: '643',
    RW: '646',
    KN: '659',
    LC: '662',
    VC: '670',
    WS: '882',
    SM: '674',
    ST: '678',
    SA: '682',
    SN: '686',
    RS: '688',
    SC: '690',
    SL: '694',
    SG: '702',
    SK: '703',
    SI: '705',
    SB: '090',
    SO: '706',
    ZA: '710',
    SS: '728',
    ES: '724',
    LK: '144',
    SD: '729',
    SR: '740',
    SE: '752',
    CH: '756',
    SY: '760',
    TW: '158',
    TJ: '762',
    TZ: '834',
    TH: '764',
    TL: '626',
    TG: '768',
    TO: '776',
    TT: '780',
    TN: '788',
    TR: '792',
    TM: '795',
    TV: '798',
    UG: '800',
    UA: '804',
    AE: '784',
    GB: '826',
    US: '840',
    UY: '858',
    UZ: '860',
    VU: '548',
    VE: '862',
    VN: '704',
    YE: '887',
    ZM: '894',
    ZW: '716',
    FK: '238',
    EH: '732',
    TF: '260',
};

const NUMERIC_TO_ISO2: Record<string, string> = Object.entries(
    ISO2_TO_NUMERIC,
).reduce(
    (acc, [iso2, num]) => {
        acc[num] = iso2;
        return acc;
    },
    {} as Record<string, string>,
);

// Approximate center coordinates for quick click-to-zoom from the top 9 cards
const COUNTRY_CENTER_COORDS: Record<string, [number, number]> = {
    US: [-95.7, 37.1],
    CA: [-106.3, 56.1],
    MX: [-102.5, 23.6],
    BR: [-51.9, -14.2],
    AR: [-63.6, -38.4],
    GB: [-3.4, 55.3],
    IE: [-8.2, 53.4],
    FR: [2.2, 46.2],
    DE: [10.4, 51.1],
    ES: [-3.7, 40.4],
    PT: [-8.2, 39.4],
    IT: [12.5, 41.8],
    NL: [5.3, 52.1],
    BE: [4.5, 50.5],
    CH: [8.2, 46.8],
    SE: [18.6, 60.1],
    NO: [8.4, 60.4],
    FI: [25.7, 61.9],
    DK: [9.5, 56.2],
    PL: [19.1, 51.9],
    UA: [31.1, 48.3],
    RU: [105.3, 61.5],
    TR: [35.2, 38.9],
    GR: [21.8, 39.0],
    RO: [24.9, 45.9],
    CZ: [15.4, 49.8],
    AT: [14.5, 47.5],
    HU: [19.5, 47.1],
    EG: [30.8, 26.8],
    ZA: [22.9, -30.5],
    NG: [8.6, 9.0],
    KE: [37.9, -0.0],
    MA: [-7.0, 31.8],
    SA: [45.0, 23.8],
    AE: [53.8, 23.4],
    QA: [51.1, 25.3],
    KW: [47.4, 29.3],
    OM: [55.9, 21.4],
    BH: [50.5, 26.0],
    JO: [36.2, 30.6],
    LB: [35.8, 33.8],
    IL: [34.8, 31.0],
    IQ: [43.6, 33.2],
    IR: [53.6, 32.4],
    IN: [78.9, 20.6],
    PK: [69.3, 30.3],
    BD: [90.3, 23.6],
    LK: [80.7, 7.8],
    NP: [84.1, 28.4],
    CN: [104.1, 35.8],
    JP: [138.2, 36.2],
    KR: [127.7, 35.9],
    TW: [120.9, 23.7],
    TH: [100.9, 15.8],
    VN: [108.2, 14.0],
    MY: [101.9, 4.2],
    SG: [103.8, 1.3],
    ID: [113.9, -0.8],
    PH: [121.7, 12.8],
    AU: [133.7, -25.2],
    NZ: [174.8, -40.9],
    CL: [-71.5, -35.6],
    CO: [-74.3, 4.5],
    PE: [-75.0, -9.1],
};

// Natural Earth polygon name aliases to canonical ISO-2 codes
const NATURAL_EARTH_NAME_TO_ISO2: Record<string, string> = {
    'united states of america': 'US',
    'russian federation': 'RU',
    russia: 'RU',
    'united kingdom': 'GB',
    'south korea': 'KR',
    'north korea': 'KP',
    'viet nam': 'VN',
    vietnam: 'VN',
    'dem. rep. congo': 'CD',
    congo: 'CG',
    'central african rep.': 'CF',
    's. sudan': 'SS',
    'bosnia and herz.': 'BA',
    'dominican rep.': 'DO',
    'eq. guinea': 'GQ',
    czechia: 'CZ',
    eswatini: 'SZ',
    'ivory coast': 'CI',
    "côte d'ivoire": 'CI',
    macedonia: 'MK',
    'north macedonia': 'MK',
    myanmar: 'MM',
    palestine: 'PS',
    taiwan: 'TW',
    iran: 'IR',
    syria: 'SY',
    tanzania: 'TZ',
    venezuela: 'VE',
    bolivia: 'BO',
    laos: 'LA',
    moldova: 'MD',
    brunei: 'BN',
    turkey: 'TR',
    türkiye: 'TR',
    'solomon is.': 'SB',
    'falkland is.': 'FK',
    'w. sahara': 'EH',
};

// Google Analytics-style intensity interpolation (dark neutral base -> cool sky -> vivid indigo/blue)
function getChoroplethFill(
    count: number,
    maxCount: number,
    isHovered: boolean,
): string {
    if (count <= 0 || maxCount <= 0) {
        return isHovered ? 'rgba(99, 102, 241, 0.25)' : '#1e293b';
    }

    // Use logarithmic-assisted linear blend so mid-tier countries remain visually distinct
    const linearRatio = count / maxCount;
    const logRatio = Math.log10(count + 1) / Math.log10(maxCount + 1);
    const t = Math.max(0.12, Math.min(1, linearRatio * 0.45 + logRatio * 0.55));

    if (isHovered) {
        return '#818cf8';
    }

    if (t >= 0.8) return '#4f46e5'; // Highest volume: Deep GA Indigo/Blue
    if (t >= 0.58) return '#6366f1'; // High volume
    if (t >= 0.36) return '#3b82f6'; // Mid-high volume
    if (t >= 0.2) return '#2563eb'; // Mid volume
    return '#1d4ed8'; // Entry active volume
}

export function WorldMap({
    countries = [],
    totalClicks = 0,
    unitLabel = 'opens',
}: WorldMapProps) {
    const [zoom, setZoom] = useState(1);
    const [center, setCenter] = useState<[number, number]>([10, 15]);
    const [hoveredGeo, setHoveredGeo] = useState<HoverGeoInfo | null>(null);
    const mapContainerRef = useRef<HTMLDivElement>(null);

    const {
        dataByNumeric,
        dataByIso2,
        dataByName,
        maxCount,
        topNineCountries,
    } = useMemo(() => {
        const byNumeric = new Map<string, CountryClickData>();
        const byIso2 = new Map<string, CountryClickData>();
        const byName = new Map<string, CountryClickData>();
        let max = 0;

        countries.forEach((c) => {
            const upper = (c.code || '').toUpperCase();
            if (c.count > max) max = c.count;

            if (upper && upper !== 'XX') {
                byIso2.set(upper, c);
                const numeric = ISO2_TO_NUMERIC[upper];
                if (numeric) {
                    byNumeric.set(numeric, c);
                }
            }
            if (c.name) {
                byName.set(c.name.toLowerCase().trim(), c);
            }
        });

        return {
            dataByNumeric: byNumeric,
            dataByIso2: byIso2,
            dataByName: byName,
            maxCount: max,
            topNineCountries: countries.slice(0, 9),
        };
    }, [countries]);

    const handleZoomIn = () => setZoom((z) => Math.min(z * 1.5, 6));
    const handleZoomOut = () => setZoom((z) => Math.max(z / 1.5, 1));
    const handleReset = () => {
        setZoom(1);
        setCenter([10, 15]);
        setHoveredGeo(null);
    };

    const focusCountry = (code: string) => {
        const coords = COUNTRY_CENTER_COORDS[code.toUpperCase()];
        if (coords) {
            setCenter(coords);
            setZoom(2.6);
        }
    };

    const updateTooltipCoords = (e: React.MouseEvent<SVGElement>) => {
        if (!mapContainerRef.current) return;
        const rect = mapContainerRef.current.getBoundingClientRect();
        const x = Math.min(
            Math.max(e.clientX - rect.left, 90),
            rect.width - 140,
        );
        const y = Math.max(e.clientY - rect.top - 12, 55);
        return { x, y };
    };

    if (countries.length === 0) {
        return (
            <div className="flex h-80 flex-col items-center justify-center rounded-xl border border-border/50 bg-background/30 text-muted-foreground">
                <Globe className="mb-2 h-8 w-8 opacity-40" />
                <p className="text-sm font-medium">
                    No geographic traffic recorded yet
                </p>
                <p className="text-xs opacity-70">
                    Country heatmap visualization will populate as traffic
                    arrives.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Map Viewport */}
            <div
                ref={mapContainerRef}
                className="relative h-[340px] w-full overflow-hidden rounded-xl border border-border/50 bg-[#0b0e14] shadow-inner select-none sm:h-[400px]"
            >
                {/* Controls Overlay */}
                <div className="absolute top-3 right-3 z-10 flex flex-col gap-1.5 rounded-lg border border-white/10 bg-black/60 p-1 backdrop-blur-md">
                    <button
                        type="button"
                        onClick={handleZoomIn}
                        title="Zoom In"
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <ZoomIn className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleZoomOut}
                        title="Zoom Out"
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <ZoomOut className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={handleReset}
                        title="Reset View"
                        className="rounded-md p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                    >
                        <RotateCcw className="h-4 w-4" />
                    </button>
                </div>

                {/* Cursor-Following Google Analytics Style Floating Tooltip */}
                {hoveredGeo && (
                    <div
                        className="pointer-events-none absolute z-30 min-w-[175px] -translate-x-1/2 -translate-y-full rounded-lg border border-white/15 bg-slate-950/95 px-3 py-2 text-xs shadow-2xl backdrop-blur-md"
                        style={{
                            left: `${hoveredGeo.x}px`,
                            top: `${hoveredGeo.y}px`,
                        }}
                    >
                        <div className="flex items-center gap-2 font-semibold text-white">
                            <CountryFlag
                                code={hoveredGeo.code}
                                name={hoveredGeo.name}
                                className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover"
                            />
                            <span className="truncate">{hoveredGeo.name}</span>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-4 border-t border-white/10 pt-1 text-[11px]">
                            <span className="text-slate-400 capitalize">
                                {unitLabel}:
                            </span>
                            <span className="font-mono font-bold text-indigo-300">
                                {hoveredGeo.count.toLocaleString()}
                                {hoveredGeo.count > 0 &&
                                    ` (${hoveredGeo.percentage}%)`}
                            </span>
                        </div>
                    </div>
                )}

                {/* Google Analytics Intensity Legend */}
                <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2.5 rounded-lg border border-white/10 bg-black/70 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
                    <span className="font-mono text-[10px] text-slate-400">
                        0
                    </span>
                    <div
                        className="h-2 w-24 rounded-full sm:w-32"
                        style={{
                            background:
                                'linear-gradient(90deg, #1e293b 0%, #1d4ed8 25%, #2563eb 50%, #6366f1 75%, #4f46e5 100%)',
                        }}
                    />
                    <span className="font-mono text-[10px] font-semibold text-indigo-300">
                        {maxCount.toLocaleString()}
                    </span>
                </div>

                {/* React Simple Maps Choropleth Canvas */}
                <ComposableMap
                    projection="geoMercator"
                    projectionConfig={{
                        scale: 120,
                        center: [10, 20],
                    }}
                    className="h-full w-full"
                >
                    <ZoomableGroup
                        zoom={zoom}
                        center={center}
                        onMoveEnd={({ coordinates, zoom: newZoom }) => {
                            if (coordinates) setCenter(coordinates);
                            if (typeof newZoom === 'number') setZoom(newZoom);
                        }}
                        maxZoom={8}
                    >
                        <Geographies geography={GEO_URL}>
                            {({ geographies }) =>
                                geographies.map((geo) => {
                                    const geoId = String(geo.id).padStart(
                                        3,
                                        '0',
                                    );
                                    const propName = String(
                                        geo.properties?.name || '',
                                    );
                                    const propLower = propName
                                        .toLowerCase()
                                        .trim();

                                    // Match country metrics by ISO numeric ID, ISO2 alias, or country name
                                    const aliasIso2 =
                                        NATURAL_EARTH_NAME_TO_ISO2[propLower];
                                    const matchedData =
                                        dataByNumeric.get(geoId) ||
                                        (aliasIso2
                                            ? dataByIso2.get(aliasIso2)
                                            : undefined) ||
                                        dataByName.get(propLower);

                                    const iso2Code =
                                        matchedData?.code ||
                                        aliasIso2 ||
                                        NUMERIC_TO_ISO2[geoId] ||
                                        'XX';

                                    const count = matchedData?.count ?? 0;
                                    const percentage =
                                        matchedData?.percentage ?? 0;
                                    const displayName =
                                        matchedData?.name ||
                                        propName ||
                                        'Unknown';
                                    const isHovered =
                                        hoveredGeo !== null &&
                                        ((hoveredGeo.code !== 'XX' &&
                                            hoveredGeo.code === iso2Code) ||
                                            hoveredGeo.name === displayName);

                                    return (
                                        <Geography
                                            key={geo.rsmKey}
                                            geography={geo}
                                            onMouseEnter={(e) => {
                                                const pos =
                                                    updateTooltipCoords(e);
                                                if (pos) {
                                                    setHoveredGeo({
                                                        name: displayName,
                                                        code: iso2Code,
                                                        count,
                                                        percentage,
                                                        x: pos.x,
                                                        y: pos.y,
                                                    });
                                                }
                                            }}
                                            onMouseMove={(e) => {
                                                const pos =
                                                    updateTooltipCoords(e);
                                                if (pos) {
                                                    setHoveredGeo((prev) =>
                                                        prev
                                                            ? {
                                                                  ...prev,
                                                                  x: pos.x,
                                                                  y: pos.y,
                                                              }
                                                            : {
                                                                  name: displayName,
                                                                  code: iso2Code,
                                                                  count,
                                                                  percentage,
                                                                  x: pos.x,
                                                                  y: pos.y,
                                                              },
                                                    );
                                                }
                                            }}
                                            onMouseLeave={() =>
                                                setHoveredGeo(null)
                                            }
                                            onClick={() => {
                                                if (iso2Code !== 'XX') {
                                                    focusCountry(iso2Code);
                                                }
                                            }}
                                            fill={getChoroplethFill(
                                                count,
                                                maxCount,
                                                isHovered,
                                            )}
                                            stroke={
                                                isHovered
                                                    ? 'rgba(255, 255, 255, 0.65)'
                                                    : count > 0
                                                      ? 'rgba(255, 255, 255, 0.25)'
                                                      : 'rgba(255, 255, 255, 0.08)'
                                            }
                                            strokeWidth={
                                                isHovered
                                                    ? 0.9 / zoom
                                                    : count > 0
                                                      ? 0.65 / zoom
                                                      : 0.45 / zoom
                                            }
                                            className={`transition-colors duration-150 outline-none ${
                                                count > 0
                                                    ? 'cursor-pointer'
                                                    : 'cursor-default'
                                            }`}
                                        />
                                    );
                                })
                            }
                        </Geographies>
                    </ZoomableGroup>
                </ComposableMap>
            </div>

            {/* Country Open Volume Breakdown - Strictly Top 9 Countries */}
            <div className="space-y-3 rounded-xl border border-border bg-card/40 p-4">
                <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
                    <span>Top countries</span>
                    <span className="font-mono text-xs font-medium tabular-nums">
                        {totalClicks.toLocaleString()} {unitLabel}
                    </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {topNineCountries.map((c, idx) => (
                        <button
                            key={c.code}
                            type="button"
                            onClick={() => focusCountry(c.code)}
                            className="group relative flex flex-col justify-between overflow-hidden rounded-lg border border-border bg-card p-3 text-left transition-colors duration-150 hover:bg-muted/40"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-2.5">
                                    <CountryFlag
                                        code={c.code}
                                        name={c.name}
                                        className="h-4 w-6 shrink-0 rounded-xs object-cover"
                                    />
                                    <span className="truncate text-sm font-medium text-foreground">
                                        {c.name}
                                    </span>
                                </div>
                                <span className="shrink-0 font-mono text-xs font-medium text-[var(--brand-ink)] tabular-nums">
                                    {c.percentage}%
                                </span>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between text-xs text-muted-foreground">
                                <span className="font-mono font-medium text-foreground/90 tabular-nums">
                                    {c.count.toLocaleString()} {unitLabel}
                                </span>
                            </div>

                            {/* Volume progress bar */}
                            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                                <div
                                    className={
                                        idx === 0
                                            ? 'h-full rounded-full bg-[var(--brand)]'
                                            : 'h-full rounded-full bg-muted-foreground/45'
                                    }
                                    style={{
                                        width: `${Math.max(4, c.percentage)}%`,
                                    }}
                                />
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
