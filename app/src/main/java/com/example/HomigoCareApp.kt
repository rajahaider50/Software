package com.example

import android.app.Application
import com.example.data.LabRepository
import com.example.data.local.LabDatabase
import com.example.util.SoundManager

class HomigoCareApp : Application() {
    lateinit var database: LabDatabase
        private set
    lateinit var repository: LabRepository
        private set
    lateinit var soundManager: SoundManager
        private set

    override fun onCreate() {
        super.onCreate()
        database = LabDatabase.getInstance(this)
        repository = LabRepository(this, database)
        soundManager = SoundManager(this)
    }
}
