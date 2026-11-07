<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;

class MakeAdminCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'user:make-admin {email : The email address of the user} {--remove : Remove admin privileges instead}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Grant or revoke admin privileges for a user';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $email = $this->argument('email');
        $user = User::where('email', $email)->first();

        if (! $user) {
            $this->error("User with email [{$email}] not found.");
            return Command::FAILURE;
        }

        $remove = $this->option('remove');
        $user->is_admin = ! $remove;
        $user->save();

        $action = $remove ? 'revoked from' : 'granted to';
        $this->info("Admin privileges successfully {$action} [{$user->name}] ({$email}).");

        return Command::SUCCESS;
    }
}

