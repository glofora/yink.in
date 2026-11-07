<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Throwable;

class DeployCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:deploy {--no-cache : Skip caching} {--optimize : Force optimize cache even in local}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Run post-deployment tasks: database migrations and cache optimization';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('=== Running Post-Deployment Tasks ===');

        // 1. Run Database Migrations safely
        try {
            DB::connection()->getPdo();
            $this->line('Checking database connection... <info>OK</info>');
            $this->line('Executing database migrations (--force)...');
            $this->call('migrate', ['--force' => true]);
        } catch (Throwable $e) {
            $this->warn('Database connection unavailable or skipped: ' . $e->getMessage());
        }

        // 2. Cache config, routes, and views for production performance
        $shouldCache = ! $this->option('no-cache') && (app()->environment('production') || $this->option('optimize'));

        if ($shouldCache) {
            $this->line('Optimizing configuration, routes, and views cache for production...');
            try {
                $this->call('config:cache');
                $this->call('route:cache');
                $this->call('view:cache');
                $this->info('Production cache built successfully.');
            } catch (Throwable $e) {
                $this->warn('Cache build warning: ' . $e->getMessage());
            }
        }

        $this->info('=== Post-Deployment Completed ===');

        return Command::SUCCESS;
    }
}
