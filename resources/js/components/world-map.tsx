import React, { useState, useMemo } from 'react';
import {
    ComposableMap,
    Geographies,
    Geography,
    Marker,
    ZoomableGroup,
} from 'react-simple-maps';
import countriesGeo from 'world-atlas/countries-110m.json';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Globe,
    ZoomIn,
    ZoomOut,
    RotateCcw,
    TrendingUp,
    Users,
} from 'lucide-react';

export interface CountryClickData {
    code: string;
    name: string;
    count: number;
    percentage: number;
}

interface WorldMapProps {
    countries: CountryClickData[];
    totalClicks: number;
}

// ISO Alpha-2 to ISO Numeric ID (used by Natural Earth world-atlas TopoJSON)
const ISO2_TO_NUMERIC: Record<string, string> = {
    US: '840',
    CA: '124',
    MX: '484',
    BR: '076',
    AR: '032',
    CL: '152',
    CO: '170',
    PE: '604',
    VE: '862',
    EC: '218',
    BO: '068',
    PY: '600',
    UY: '858',
    GB: '826',
    DE: '276',
    FR: '250',
    IT: '380',
    ES: '724',
    PT: '620',
    NL: '528',
    BE: '056',
    CH: '756',
    AT: '040',
    SE: '752',
    NO: '578',
    FI: '246',
    DK: '208',
    IE: '372',
    PL: '616',
    UA: '804',
    CZ: '203',
    RO: '642',
    GR: '300',
    TR: '792',
    RU: '643',
    IN: '356',
    PK: '586',
    BD: '050',
    LK: '144',
    NP: '524',
    CN: '156',
    JP: '392',
    KR: '410',
    TW: '158',
    HK: '344',
    SG: '702',
    MY: '458',
    ID: '360',
    TH: '764',
    VN: '704',
    PH: '608',
    AU: '036',
    NZ: '554',
    AE: '784',
    SA: '682',
    QA: '634',
    KW: '414',
    OM: '512',
    IL: '376',
    EG: '818',
    ZA: '710',
    NG: '566',
    KE: '404',
    GH: '288',
    MA: '504',
};

// Numeric to ISO Alpha-2 reverse lookup
const NUMERIC_TO_ISO2: Record<string, string> = Object.fromEntries(
    Object.entries(ISO2_TO_NUMERIC).map(([alpha2, num]) => [num, alpha2]),
);

// Geographic coordinates [longitude, latitude] for accurate marker placement
const COUNTRY_MARKER_COORDS: Record<string, [number, number]> = {
    US: [-95.71, 37.09],
    CA: [-106.34, 56.13],
    MX: [-102.55, 23.63],
    BR: [-51.92, -14.23],
    AR: [-63.61, -38.41],
    CL: [-71.54, -35.67],
    CO: [-74.29, 4.57],
    PE: [-75.01, -9.19],
    GB: [-3.43, 55.37],
    DE: [10.45, 51.16],
    FR: [2.21, 46.22],
    IT: [12.56, 41.87],
    ES: [-3.74, 40.46],
    PT: [-8.22, 39.39],
    NL: [5.29, 52.13],
    BE: [4.46, 50.5],
    CH: [8.22, 46.81],
    AT: [14.55, 47.51],
    SE: [18.64, 60.12],
    NO: [8.46, 60.47],
    FI: [25.74, 61.92],
    DK: [9.5, 56.26],
    IE: [-8.24, 53.41],
    PL: [19.14, 51.91],
    UA: [31.16, 48.37],
    RU: [105.31, 61.52],
    TR: [35.24, 38.96],
    GR: [21.82, 39.07],
    IN: [78.96, 20.59],
    PK: [69.34, 30.37],
    BD: [90.35, 23.68],
    LK: [80.77, 7.87],
    NP: [84.12, 28.39],
    CN: [104.19, 35.86],
    JP: [138.25, 36.2],
    KR: [127.76, 35.9],
    TW: [120.96, 23.69],
    SG: [103.81, 1.35],
    MY: [101.97, 4.21],
    ID: [113.92, -0.78],
    TH: [100.99, 15.87],
    VN: [108.27, 14.05],
    PH: [121.77, 12.87],
    AU: [133.77, -25.27],
    NZ: [174.88, -40.9],
    AE: [53.84, 23.42],
    SA: [45.07, 23.88],
    QA: [51.18, 25.35],
    KW: [47.48, 29.31],
    OM: [55.92, 21.51],
    IL: [34.85, 31.04],
    EG: [30.8, 26.82],
    ZA: [22.93, -30.55],
    NG: [8.67, 9.08],
    KE: [37.9, -0.02],
    GH: [-1.02, 7.94],
    MA: [-7.09, 31.79],
};

const getCountryFlag = (code: string): string => {
    if (!code || code === 'XX' || code.length !== 2) return '🌐';
    const upper = code.toUpperCase();
    return String.fromCodePoint(
        ...[...upper].map((c) => 127397 + c.charCodeAt(0)),
    );
};

export function WorldMap({ countries = [], totalClicks = 0 }: WorldMapProps) {
    const [hoveredCountry, setHoveredCountry] =
        useState<CountryClickData | null>(null);
    const [selectedCountry, setSelectedCountry] =
        useState<CountryClickData | null>(null);
    const [position, setPosition] = useState<{
        coordinates: [number, number];
        zoom: number;
    }>({
        coordinates: [0, 20],
        zoom: 1,
    });

    // Lookup map by ISO-2 code (uppercase)
    const countryDataMap = useMemo(() => {
        const map = new Map<string, CountryClickData>();
        countries.forEach((c) => {
            map.set(c.code.toUpperCase(), c);
        });
        return map;
    }, [countries]);

    const maxClicks = useMemo(() => {
        return Math.max(...countries.map((c) => c.count), 1);
    }, [countries]);

    // Calculate theme indigo color density based on traffic share
    const getCountryFill = (data: CountryClickData | undefined) => {
        if (!data || data.count === 0) {
            return '#1e293b'; // Slate 800 for unvisited countries in dark mode
        }
        const intensity = data.count / maxClicks;
        if (intensity > 0.6) return '#4338ca'; // Indigo 700
        if (intensity > 0.3) return '#4f46e5'; // Indigo 600
        if (intensity > 0.1) return '#6366f1'; // Indigo 500
        return '#818cf8'; // Indigo 400
    };

    const handleZoomIn = () => {
        if (position.zoom >= 4) return;
        setPosition((pos) => ({ ...pos, zoom: pos.zoom * 1.5 }));
    };

    const handleZoomOut = () => {
        if (position.zoom <= 1) return;
        setPosition((pos) => ({ ...pos, zoom: Math.max(1, pos.zoom / 1.5) }));
    };

    const handleResetZoom = () => {
        setPosition({ coordinates: [0, 20], zoom: 1 });
        setSelectedCountry(null);
    };

    const handleSelectCountry = (country: CountryClickData) => {
        if (selectedCountry?.code === country.code) {
            setSelectedCountry(null);
            return;
        }
        setSelectedCountry(country);
        const coords = COUNTRY_MARKER_COORDS[country.code.toUpperCase()];
        if (coords) {
            setPosition({ coordinates: coords, zoom: 2.2 });
        }
    };

    return (
        <Card className="border border-border/80 shadow-xs">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                    <CardTitle className="flex items-center gap-2 text-base font-semibold">
                        <Globe className="h-4 w-4 text-indigo-500" />
                        Global Audience & Country Heat Map
                    </CardTitle>
                    <CardDescription className="text-xs">
                        Authentic Natural Earth country boundaries with live
                        open markers and density heat mapping
                    </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Badge
                        variant="outline"
                        className="gap-1.5 font-mono text-xs"
                    >
                        <Users className="h-3 w-3 text-indigo-500" />
                        {countries.length}{' '}
                        {countries.length === 1 ? 'Country' : 'Countries'}
                    </Badge>
                </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-2">
                {/* Real SVG Map Canvas */}
                <div className="relative w-full overflow-hidden rounded-xl border border-border/60 bg-slate-950 p-1 shadow-inner sm:p-2">
                    <ComposableMap
                        projection="geoEqualEarth"
                        projectionConfig={{
                            scale: 155,
                            center: [0, 10],
                        }}
                        className="h-auto w-full select-none"
                        style={{ minHeight: '300px', maxHeight: '460px' }}
                    >
                        <ZoomableGroup
                            zoom={position.zoom}
                            center={position.coordinates}
                            onMoveEnd={(pos) =>
                                setPosition({
                                    coordinates: pos.coordinates || [0, 20],
                                    zoom: pos.zoom ?? 1,
                                })
                            }
                        >
                            <Geographies geography={countriesGeo as any}>
                                {({ geographies }) =>
                                    geographies.map((geo) => {
                                        const numericId = String(
                                            geo.id,
                                        ).padStart(3, '0');
                                        const iso2 =
                                            NUMERIC_TO_ISO2[numericId] ||
                                            NUMERIC_TO_ISO2[String(geo.id)];
                                        const countryData = iso2
                                            ? countryDataMap.get(iso2)
                                            : countries.find(
                                                  (c) =>
                                                      c.name.toLowerCase() ===
                                                      String(
                                                          geo.properties
                                                              ?.name || '',
                                                      ).toLowerCase(),
                                              );

                                        const isHovered =
                                            hoveredCountry?.code ===
                                            countryData?.code;
                                        const isSelected =
                                            selectedCountry?.code ===
                                            countryData?.code;
                                        const hasClicks =
                                            (countryData?.count || 0) > 0;

                                        return (
                                            <Geography
                                                key={geo.rsmKey}
                                                geography={geo}
                                                fill={
                                                    isSelected
                                                        ? '#818cf8'
                                                        : isHovered
                                                          ? '#6366f1'
                                                          : getCountryFill(
                                                                countryData,
                                                            )
                                                }
                                                stroke="#334155"
                                                strokeWidth={
                                                    hasClicks || isHovered
                                                        ? 0.8
                                                        : 0.4
                                                }
                                                className={`transition-colors duration-200 outline-none ${
                                                    hasClicks
                                                        ? 'cursor-pointer hover:fill-indigo-400'
                                                        : 'hover:fill-slate-700'
                                                }`}
                                                style={{ outline: 'none' }}
                                                onMouseEnter={() => {
                                                    if (countryData) {
                                                        setHoveredCountry(
                                                            countryData,
                                                        );
                                                    } else if (
                                                        geo.properties?.name
                                                    ) {
                                                        setHoveredCountry({
                                                            code: iso2 || 'XX',
                                                            name: String(
                                                                geo.properties
                                                                    .name,
                                                            ),
                                                            count: 0,
                                                            percentage: 0,
                                                        });
                                                    }
                                                }}
                                                onMouseLeave={() =>
                                                    setHoveredCountry(null)
                                                }
                                                onClick={() => {
                                                    if (countryData) {
                                                        handleSelectCountry(
                                                            countryData,
                                                        );
                                                    }
                                                }}
                                            />
                                        );
                                    })
                                }
                            </Geographies>

                            {/* Accurate Point Markers for Countries with Traffic */}
                            {countries.map((country) => {
                                const coords =
                                    COUNTRY_MARKER_COORDS[
                                        country.code.toUpperCase()
                                    ];
                                if (!coords) return null;

                                const isHovered =
                                    hoveredCountry?.code === country.code;
                                const isSelected =
                                    selectedCountry?.code === country.code;
                                const ratio = country.count / maxClicks;
                                const radius = Math.max(
                                    5,
                                    Math.min(14, Math.round(5 + ratio * 9)),
                                );

                                return (
                                    <Marker
                                        key={`marker-${country.code}`}
                                        coordinates={coords}
                                        onMouseEnter={() =>
                                            setHoveredCountry(country)
                                        }
                                        onMouseLeave={() =>
                                            setHoveredCountry(null)
                                        }
                                        onClick={() =>
                                            handleSelectCountry(country)
                                        }
                                        className="cursor-pointer"
                                    >
                                        {/* Animated pulse ring */}
                                        <circle
                                            r={radius + 4}
                                            fill="none"
                                            stroke="#a5b4fc"
                                            strokeWidth="1.5"
                                            className="animate-ping opacity-60"
                                            style={{
                                                animationDuration: '2.5s',
                                            }}
                                        />

                                        {/* Marker Core */}
                                        <circle
                                            r={radius}
                                            fill={
                                                isHovered || isSelected
                                                    ? '#ffffff'
                                                    : '#6366f1'
                                            }
                                            stroke="#4f46e5"
                                            strokeWidth={2}
                                        />

                                        {/* Click count label inside pin if big enough */}
                                        {radius >= 8 && (
                                            <text
                                                textAnchor="middle"
                                                y={3}
                                                fontSize={9}
                                                fontWeight="bold"
                                                fill={
                                                    isHovered || isSelected
                                                        ? '#1e1b4b'
                                                        : '#ffffff'
                                                }
                                                className="pointer-events-none font-mono select-none"
                                            >
                                                {country.count > 999
                                                    ? `${Math.round(country.count / 100) / 10}k`
                                                    : country.count}
                                            </text>
                                        )}
                                    </Marker>
                                );
                            })}
                        </ZoomableGroup>
                    </ComposableMap>

                    {/* Floating Zoom & Pan Controls */}
                    <div className="absolute top-3 right-3 flex flex-col gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 p-1 shadow-lg backdrop-blur-md">
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={handleZoomIn}
                            className="h-7 w-7 text-slate-300 hover:bg-slate-800 hover:text-white"
                            title="Zoom In"
                        >
                            <ZoomIn className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={handleZoomOut}
                            className="h-7 w-7 text-slate-300 hover:bg-slate-800 hover:text-white"
                            title="Zoom Out"
                        >
                            <ZoomOut className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            onClick={handleResetZoom}
                            className="h-7 w-7 text-slate-300 hover:bg-slate-800 hover:text-white"
                            title="Reset View"
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                    </div>

                    {/* Floating Tooltip */}
                    {hoveredCountry && (
                        <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex animate-in items-center gap-3 rounded-lg border border-indigo-500/40 bg-slate-900/95 px-3 py-2 shadow-2xl backdrop-blur-md zoom-in-95 fade-in">
                            <span className="text-2xl">
                                {getCountryFlag(hoveredCountry.code)}
                            </span>
                            <div>
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                                    <span>{hoveredCountry.name}</span>
                                    {hoveredCountry.code !== 'XX' && (
                                        <span className="font-mono text-[10px] text-indigo-300">
                                            ({hoveredCountry.code})
                                        </span>
                                    )}
                                </div>
                                <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                                    {hoveredCountry.count > 0 ? (
                                        <>
                                            <span className="font-mono font-bold text-indigo-400">
                                                {hoveredCountry.count.toLocaleString()}{' '}
                                                {hoveredCountry.count === 1
                                                    ? 'open'
                                                    : 'opens'}
                                            </span>
                                            <span className="text-slate-500">
                                                •
                                            </span>
                                            <span className="font-mono text-slate-300">
                                                {hoveredCountry.percentage}% of
                                                traffic
                                            </span>
                                        </>
                                    ) : (
                                        <span className="text-slate-400">
                                            0 opens recorded
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Map Legend */}
                    <div className="absolute right-3 bottom-3 hidden rounded-md border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-[10px] text-slate-400 shadow-sm sm:flex sm:items-center sm:gap-2">
                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-indigo-500" />{' '}
                            High Traffic
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-indigo-400" />{' '}
                            Active
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-slate-700" />{' '}
                            0 Opens
                        </span>
                    </div>
                </div>

                {/* Country Breakdown Cards */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        <span className="flex items-center gap-1.5">
                            <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
                            Country Open Volume Breakdown
                        </span>
                        <span>{totalClicks.toLocaleString()} Total Opens</span>
                    </div>

                    {countries.length === 0 ? (
                        <div className="py-6 text-center text-xs text-muted-foreground">
                            No country click data recorded yet. Clicks will
                            illuminate real country shapes on this map as soon
                            as visitors click your link!
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                            {countries.map((c, idx) => {
                                const isSelected =
                                    selectedCountry?.code === c.code;
                                return (
                                    <div
                                        key={c.code}
                                        onClick={() => handleSelectCountry(c)}
                                        className={`cursor-pointer rounded-lg border p-2.5 transition-all duration-150 ${
                                            isSelected
                                                ? 'border-indigo-500 bg-indigo-500/10 shadow-sm ring-1 ring-indigo-500/50'
                                                : 'border-border/70 bg-muted/30 hover:border-border hover:bg-muted/60'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2 truncate">
                                                <span className="text-lg">
                                                    {getCountryFlag(c.code)}
                                                </span>
                                                <div className="truncate">
                                                    <div className="truncate text-xs font-semibold text-foreground">
                                                        {c.name}
                                                    </div>
                                                    <div className="font-mono text-[10px] text-muted-foreground">
                                                        #{idx + 1} • {c.code}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <div className="font-mono text-xs font-bold text-foreground">
                                                    {c.count.toLocaleString()}
                                                </div>
                                                <div className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                                                    {c.percentage}%
                                                </div>
                                            </div>
                                        </div>

                                        {/* Country Progress Bar */}
                                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                                            <div
                                                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                                                style={{
                                                    width: `${Math.max(4, c.percentage)}%`,
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
