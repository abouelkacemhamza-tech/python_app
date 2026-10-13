import { useRouteError, Link } from "react-router-dom"

interface RouteError {
  statusText?: string
  message?: string
}

export default function ErrorPage() {
  const error = useRouteError() as RouteError
  console.error(error)

  return (
    <div id="error-page" className="flex flex-col items-center justify-center h-screen bg-gray-100">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-600">Oops!</h1>
        <p className="mt-4 text-xl text-gray-700">Sorry, an unexpected error has occurred.</p>
        <p className="mt-2 text-lg text-gray-500">
          <i>{error.statusText || error.message}</i>
        </p>
        <Link to="/" className="mt-6 inline-block bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
          Go Home
        </Link>
      </div>
    </div>
  )
}
