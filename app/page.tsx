"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { UserPlus, Shield, ArrowLeft } from "lucide-react"
import dynamic from "next/dynamic"

const RegistrationForm = dynamic(() => import("@/components/registration-form"), {
  loading: () => <div className="text-center p-8">Loading...</div>,
  ssr: false,
})

const VerificationForm = dynamic(() => import("@/components/verification-form"), {
  loading: () => <div className="text-center p-8">Loading...</div>,
  ssr: false,
})

type Mode = "home" | "register" | "verify"

export default function Home() {
  const [mode, setMode] = useState<Mode>("home")

  if (mode === "register") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4">
          <Button variant="ghost" onClick={() => setMode("home")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
          <RegistrationForm />
        </div>
      </div>
    )
  }

  if (mode === "verify") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4">
          <Button variant="ghost" onClick={() => setMode("home")} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Button>
          <VerificationForm />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-100 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-gray-900">Aadhaar Face Verification System</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Secure identity verification using Aadhaar number and facial recognition technology
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setMode("register")}>
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <UserPlus className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle className="text-xl">Register New User</CardTitle>
              <CardDescription>Register your Aadhaar details with face capture for future verification</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-blue-600 hover:bg-blue-700">Start Registration</Button>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setMode("verify")}>
            <CardHeader className="text-center">
              <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Shield className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle className="text-xl">Verify Identity</CardTitle>
              <CardDescription>Verify your identity using Aadhaar number and live face recognition</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full bg-green-600 hover:bg-green-700">Start Verification</Button>
            </CardContent>
          </Card>
        </div>

        <div className="text-center text-sm text-gray-500 max-w-2xl mx-auto">
          <p>
            This system uses advanced facial recognition technology to verify identity. Your biometric data is securely
            stored and processed according to privacy regulations.
          </p>
        </div>
      </div>
    </div>
  )
}
