import { publishGPSUpdate } from './gpsSync'
import { useEffect, useRef, useState } from 'react'
import {
    Map as MapLibreMap,
    NavigationControl,
    Marker,
    setWorkerUrl,
} from 'maplibre-gl'

import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import './MapView.css'

setWorkerUrl(workerUrl)

// Simulated route around Tunis

const routeCoordinates: [number, number][] = [
    [10.1815, 36.8065],
    [10.1770, 36.8075],
    [10.1720, 36.8090],
    [10.1670, 36.8110],
    [10.1620, 36.8130],
    [10.1570, 36.8150],
    [10.1520, 36.8170],
    [10.1470, 36.8190],
    [10.1420, 36.8210],
]


export default function MapView() {
    const mapContainer = useRef<HTMLDivElement | null>(null)
    const [mapLoaded, setMapLoaded] = useState(false)
    const [simulationActive, setSimulationActive] = useState(false)

    useEffect(() => {
        if (!mapContainer.current) return

        const map = new MapLibreMap({
            container: mapContainer.current,
            style: 'https://tiles.openfreemap.org/styles/liberty',
            center: [10.23, 36.812],
            zoom: 11,
            pitch: 35,
            attributionControl: false,
        })

        map.addControl(
            new NavigationControl({ visualizePitch: true }),
            'top-right'
        )

        let marker: Marker | null = null
        let interval: ReturnType<typeof setInterval> | null = null

        map.on('load', () => {
            setMapLoaded(true)

            // Draw simulated route
            map.addSource('truck-route', {
                type: 'geojson',
                data: {
                    type: 'Feature',
                    properties: {},
                    geometry: {
                        type: 'LineString',
                        coordinates: routeCoordinates,
                    },
                },
            })

            map.addLayer({
                id: 'truck-route-line',
                type: 'line',
                source: 'truck-route',
                paint: {
                    'line-color': '#5B91A3',
                    'line-width': 5,
                    'line-opacity': 0.9,
                },
            })

            // Create truck marker
            const truckElement = document.createElement('div')
            truckElement.className = 'gps-truck-marker'
            truckElement.textContent = '🚚'

            marker = new Marker({
                element: truckElement,
                anchor: 'bottom',
            })
                .setLngLat(routeCoordinates[0])
                .addTo(map)

            // Animate the simulated GPS position
            let currentIndex = 0

            const publishCurrentPosition = () => {
                const [longitude, latitude] = routeCoordinates[currentIndex]

                marker?.setLngLat([longitude, latitude])

                publishGPSUpdate({
                    longitude,
                    latitude,
                    index: currentIndex,
                    progress: currentIndex / (routeCoordinates.length - 1),
                })

                setSimulationActive(true)
            }

            // Publish the initial position immediately
            publishCurrentPosition()

            // Continue simulated GPS updates
            interval = setInterval(() => {
                currentIndex = (currentIndex + 1) % routeCoordinates.length
                publishCurrentPosition()
            }, 1800)
        })

        map.on('error', (event) => {
            console.error('MapLibre error:', event.error)
        })

        return () => {
            if (interval) clearInterval(interval)
            map.remove()
        }
    }, [])

    return (
        <div className="map-view-container">
            <div ref={mapContainer} className="map-canvas" />

            {!mapLoaded && (
                <div className="map-loading">
                    Loading geographic map...
                </div>
            )}

            <div className="map-status">
                <span
                    className={
                        mapLoaded
                            ? 'map-status-dot connected'
                            : 'map-status-dot'
                    }
                />
                {mapLoaded ? 'MAP CONNECTED' : 'INITIALIZING MAP'}
            </div>

            {mapLoaded && (
                <div className="gps-simulation-label">
                    <span className="gps-pulse" />
                    {simulationActive ? 'GPS SIMULATION ACTIVE' : 'GPS SIMULATION READY'}
                </div>
            )}
        </div>
    )
}
