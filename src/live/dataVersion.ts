import { createContext, useContext } from 'react'

/**
 * Versión de los datos en vivo. Va por contexto con useState (no por Zustand) para que el
 * aumento de versión pueda marcarse como transición: React lo renderiza sin bloquear los clics.
 */
export const DataVersionContext = createContext(0)

export const useDataVersion = () => useContext(DataVersionContext)
