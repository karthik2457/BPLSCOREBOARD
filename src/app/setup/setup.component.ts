import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { MatchService } from '../services/match.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-setup',
  templateUrl: './setup.component.html',


  styleUrls: ['./setup.component.css']
})
export class SetupComponent {
  teamA = '';
  teamB = '';
  overs = 5;

  // ✅ openers
  opener1 = '';
  opener2 = '';
  teamABowlersList = '';
  teamBBowlersList = '';

  // ✅ rule type
  ruleType: 'gully' | 'international' = 'gully';

  constructor(private matchService: MatchService, private router: Router) { }

  startMatch() {

    // ✅ validation
    if (!this.teamA || !this.teamB) {
      alert('Please enter team names');
      return;
    }

    if (!this.opener1 || !this.opener2) {
      alert('Please enter opening batsmen');
      return;
    }

    const match = {

      teamA: this.teamA,
      teamB: this.teamB,

      totalOvers: this.overs,

      score: 0,
      wickets: 0,
      extras: 0,

      currentOver: 0,
      balls: 0,

      innings: 1,
      isMatchEnded: false,

      ruleType: this.ruleType,

      // ✅ players lists
      teamAPlayers: [],
      teamBPlayers: [],
      bowler: {
        name: '',
        balls: 0,
        runs: 0,
        wickets: 0
      },

      teamABowlersList: this.teamABowlersList.split(',').map(b => b.trim()),
      teamBBowlersList: this.teamBBowlersList.split(',').map(b => b.trim()),
      teamABowlers: [],
      teamBBowlers: [],

      // teamABowlers: [],
      // teamBBowlers: [],

      // ✅ batsmen (user-defined)
      striker: {
        name: this.opener1,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0
      },

      nonStriker: {
        name: this.opener2,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0
      }

    };

    // ✅ save match
    this.matchService.saveCurrentMatch(match);
    this.router.navigate(['/result']);
  }
}
